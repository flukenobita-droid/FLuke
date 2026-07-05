import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { subscriptionAPI } from '../services/api';
import { useNavigate, useLocation } from 'react-router-dom';
import { Crown } from 'lucide-react';

export default function SubscriptionManage() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState(location.state?.selectedPlan || null);
  const [billing, setBilling] = useState(location.state?.billing || 'monthly');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('promptpay');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [subRes, plansRes, payRes] = await Promise.all([
        subscriptionAPI.getStatus().catch(() => ({ data: {} })),
        subscriptionAPI.getPlans().catch(() => ({ data: { plans: [] } })),
        subscriptionAPI.getPayments().catch(() => ({ data: { payments: [] } }))
      ]);
      setSubscription(subRes.data);
      setPlans(plansRes.data?.plans || []);
      setPayments(payRes.data?.payments || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    setProcessing(true);
    try {
      await subscriptionAPI.subscribe({
        plan_id: billing === 'yearly' ? 'premium_yearly' : 'premium_monthly',
        billing_cycle: billing,
        payment_method: paymentMethod,
        payment_reference: `PAY-${Date.now()}`
      });
      await loadData();
      setShowPayment(false);
      setSelectedPlan(null);
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm(t('subscription.confirmCancel', 'Are you sure you want to cancel? You will lose access to premium features.'))) return;
    try {
      await subscriptionAPI.cancel();
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const paymentMethods = [
    { id: 'promptpay', name: 'PromptPay', icon: '💳' },
    { id: 'credit_card', name: 'Credit/Debit Card', icon: '💳' },
    { id: 'bank_transfer', name: 'Bank Transfer', icon: '🏦' },
    { id: 'truemoney', name: 'TrueMoney Wallet', icon: '📱' },
    { id: 'invoice', name: 'Invoice', icon: '📄' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          {t('subscription.manage', 'Subscription Management')}
        </h1>

        {/* Current Plan */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {t('subscription.currentPlan', 'Current Plan')}
          </h2>

          <div className="flex items-center justify-between">
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                subscription?.is_premium
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {subscription?.plan_name || 'Free Trial'}
              </span>
              {subscription?.end_date && (
                <p className="text-sm text-gray-500 mt-2">
                  {t('subscription.expires', 'Expires')}: {new Date(subscription.end_date).toLocaleDateString()}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">
                {subscription?.is_premium ? '฿1,499/mo' : '฿0'}
              </p>
              {subscription?.is_premium && (
                <button
                  onClick={handleCancel}
                  className="text-red-600 text-sm hover:underline mt-1"
                >
                  {t('subscription.cancel', 'Cancel Subscription')}
                </button>
              )}
            </div>
          </div>

          {/* Usage */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">
                {t('subscription.projectsUsed', 'Projects Used')}
              </span>
              <span className="font-medium">
                {subscription?.projects_used} / {subscription?.max_projects === -1 ? '∞' : subscription?.max_projects}
              </span>
            </div>
            {subscription?.max_projects !== -1 && (
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${Math.min((subscription?.projects_used / subscription?.max_projects) * 100, 100)}%` }}
                ></div>
              </div>
            )}
          </div>
        </div>

        {/* Upgrade Section */}
        {!subscription?.is_premium && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {t('subscription.upgrade', 'Upgrade to Premium')}
            </h2>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              {plans.filter(p => p.id !== 'free').map(plan => (
                <div
                  key={plan.id}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                    selectedPlan === plan.id
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => { setSelectedPlan(plan.id); setShowPayment(true); }}
                >
                  <h3 className="font-semibold">{plan.name_th || plan.name}</h3>
                  <p className="text-2xl font-bold mt-2">
                    {plan.price_monthly === 0 && plan.price_yearly === 0
                      ? '฿0'
                      : plan.id === 'premium_yearly'
                        ? `฿${plan.price_yearly.toLocaleString()}/yr`
                        : `฿${plan.price_monthly.toLocaleString()}/mo`
                    }
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {plan.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Premium Benefits */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Crown size={20} className="text-yellow-500" />
                {t('subscription.premiumBenefits', 'สิทธิพิเศษ Premium')}
              </h3>
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  { icon: '📊', title: { en: 'Unlimited Projects', th: 'ไม่จำกัดโครงการ', cn: '无限项目' }, desc: { en: 'Create as many projects as you need', th: 'สร้างโครงการได้ไม่จำกัดจำนวน', cn: '创建任意数量的项目' } },
                  { icon: '👥', title: { en: 'Unlimited Team', th: 'ไม่จำกัดทีมงาน', cn: '无限团队' }, desc: { en: 'Add all team members with role-based access', th: 'เพิ่มทีมงานได้ทุกคน ตามบทบาท', cn: '添加所有团队成员' } },
                  { icon: '📅', title: { en: 'Gantt Chart & Kanban', th: 'Gantt Chart & Kanban Board', cn: '甘特图和看板' }, desc: { en: 'Visual project planning and task management', th: 'วางแผนโครงการแบบภาพ จัดการงานแบบลากวาง', cn: '可视化项目规划和任务管理' } },
                  { icon: '📄', title: { en: 'Advanced Reports + PDF', th: 'รายงานขั้นสูง + PDF', cn: '高级报告 + PDF' }, desc: { en: 'Export professional reports as PDF', th: 'ส่งออกรายงานมืออาชีพเป็น PDF', cn: '导出专业PDF报告' } },
                  { icon: '🔔', title: { en: 'Real-time + LINE Notification', th: 'แจ้งเตือน Real-time + LINE', cn: '实时 + LINE通知' }, desc: { en: 'Get notified instantly via LINE', th: 'รับแจ้งเตือนทันทีผ่าน LINE', cn: '通过LINE即时通知' } },
                  { icon: '📈', title: { en: 'Financial Forecasting', th: 'ทำนายการเงิน', cn: '财务预测' }, desc: { en: 'Predict cash flow and expenses', th: 'คาดการณ์กระแสเงินสดและค่าใช้จ่าย', cn: '预测现金流和支出' } },
                  { icon: '🔗', title: { en: 'API Access', th: 'เปิดใช้ API', cn: 'API访问' }, desc: { en: 'Connect with ERP and accounting systems', th: 'เชื่อมต่อกับระบบ ERP และบัญชี', cn: '连接ERP和会计系统' } },
                  { icon: '🎨', title: { en: 'Custom Branding', th: 'ใส่โลโก้บริษัท', cn: '自定义品牌' }, desc: { en: 'Use your own logo and brand colors', th: 'ใช้โลโก้และสีแบรนด์ของคุณเอง', cn: '使用自己的Logo和品牌颜色' } },
                  { icon: '⚡', title: { en: 'Priority Support', th: 'สนับสนุนพิเศษ', cn: '优先支持' }, desc: { en: 'Fast response from our support team', th: 'ทีมงานตอบเร็วกว่า', cn: '团队快速响应' } },
                ].map((b, i) => (
                  <div key={i} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-gray-100">
                    <span className="text-xl mt-0.5">{b.icon}</span>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{b.title[lang] || b.title.en}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{b.desc[lang] || b.desc.en}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Payment Modal */}
        {showPayment && selectedPlan && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold mb-4">
                {t('subscription.selectPayment', 'Select Payment Method')}
              </h3>

              <div className="space-y-3 mb-6">
                {paymentMethods.map(method => (
                  <label
                    key={method.id}
                    className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition ${
                      paymentMethod === method.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="mr-3"
                    />
                    <span className="text-xl mr-3">{method.icon}</span>
                    <span className="font-medium">{method.name}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowPayment(false)}
                  className="flex-1 py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  {t('common.cancel', 'Cancel')}
                </button>
                <button
                  onClick={handleSubscribe}
                  disabled={processing}
                  className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {processing ? t('common.processing', 'Processing...') : t('subscription.pay', 'Pay Now')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment History */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {t('subscription.paymentHistory', 'Payment History')}
          </h2>

          {payments.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              {t('subscription.noPayments', 'No payment history')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 text-sm font-medium text-gray-500">Date</th>
                    <th className="text-left py-3 text-sm font-medium text-gray-500">Amount</th>
                    <th className="text-left py-3 text-sm font-medium text-gray-500">Method</th>
                    <th className="text-left py-3 text-sm font-medium text-gray-500">Status</th>
                    <th className="text-left py-3 text-sm font-medium text-gray-500">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(payment => (
                    <tr key={payment.id} className="border-b border-gray-100">
                      <td className="py-3 text-sm">
                        {new Date(payment.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-sm font-medium">
                        ฿{payment.amount?.toLocaleString()}
                      </td>
                      <td className="py-3 text-sm capitalize">
                        {payment.payment_method?.replace('_', ' ')}
                      </td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          payment.status === 'completed' ? 'bg-green-100 text-green-800' :
                          payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-blue-600">
                        {payment.invoice_number}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
