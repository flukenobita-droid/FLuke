import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { subscriptionAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Pricing() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [billing, setBilling] = useState('monthly');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
    loadSubscription();
  }, []);

  const loadPlans = async () => {
    try {
      const res = await subscriptionAPI.getPlans();
      setPlans(res.data?.plans || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSubscription = async () => {
    try {
      const res = await subscriptionAPI.getStatus();
      setSubscription(res.data || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = (planId) => {
    navigate('/subscription/manage', { state: { selectedPlan: planId, billing } });
  };

  const features = {
    free: [
      { name: '3 Projects', included: true },
      { name: 'Basic Milestones', included: true },
      { name: 'Basic Payments', included: true },
      { name: 'Basic Progress Tracking', included: true },
      { name: 'Basic Messages', included: true },
      { name: 'Gantt Chart', included: false },
      { name: 'Kanban Board', included: false },
      { name: 'Advanced Reports', included: false },
      { name: 'PDF Export', included: false },
      { name: 'Multi-user Team', included: false },
      { name: 'Financial Forecasting', included: false },
      { name: 'Priority Support', included: false },
    ],
    premium: [
      { name: 'Unlimited Projects', included: true },
      { name: 'All Free Features', included: true },
      { name: 'Gantt Chart', included: true },
      { name: 'Kanban Board', included: true },
      { name: 'Advanced Reports', included: true },
      { name: 'PDF Export', included: true },
      { name: 'Multi-user Team', included: true },
      { name: 'Financial Forecasting', included: true },
      { name: 'Priority Support', included: true },
      { name: 'Custom Branding', included: true },
      { name: 'API Access', included: true },
    ],
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            {t('pricing.title', 'Simple Pricing')}
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {t('pricing.subtitle', 'Start free with 3 projects. Upgrade for unlimited access and premium features.')}
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <div className="bg-gray-200 rounded-lg p-1">
            <button
              onClick={() => setBilling('monthly')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition ${
                billing === 'monthly' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('pricing.monthly', 'Monthly')}
            </button>
            <button
              onClick={() => setBilling('yearly')}
              className={`px-6 py-2 rounded-md text-sm font-medium transition ${
                billing === 'yearly' ? 'bg-white text-gray-900 shadow' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t('pricing.yearly', 'Yearly')}
              <span className="ml-2 bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full">
                -17%
              </span>
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Free Plan */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
            <div className="text-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">{t('pricing.free', 'Free Trial')}</h3>
              <p className="text-gray-600 mt-2">{t('pricing.freeDesc', 'Get started with 3 projects')}</p>
              <div className="mt-4">
                <span className="text-5xl font-bold text-gray-900">฿0</span>
                <span className="text-gray-500">/{t('pricing.forever', 'forever')}</span>
              </div>
            </div>

            <ul className="space-y-3 mb-8">
              {features.free.map((f, i) => (
                <li key={i} className="flex items-center">
                  {f.included ? (
                    <svg className="w-5 h-5 text-green-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-gray-300 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                  <span className={f.included ? 'text-gray-700' : 'text-gray-400'}>{f.name}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSubscribe('free')}
              disabled={subscription?.plan === 'free'}
              className="w-full py-3 px-6 rounded-lg border-2 border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition disabled:opacity-50"
            >
              {subscription?.plan === 'free' ? t('pricing.currentPlan', 'Current Plan') : t('pricing.getStarted', 'Get Started')}
            </button>
          </div>

          {/* Premium Plan */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl shadow-xl p-8 text-white relative">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2">
              <span className="bg-yellow-400 text-yellow-900 text-sm font-bold px-4 py-1 rounded-full">
                {t('pricing.popular', 'MOST POPULAR')}
              </span>
            </div>

            <div className="text-center mb-6">
              <h3 className="text-2xl font-bold">{t('pricing.premium', 'Premium')}</h3>
              <p className="text-blue-100 mt-2">{t('pricing.premiumDesc', 'Everything you need for your construction projects')}</p>
              <div className="mt-4">
                <span className="text-5xl font-bold">
                  ฿{billing === 'monthly' ? '1,499' : '14,990'}
                </span>
                <span className="text-blue-200">/{billing === 'monthly' ? t('pricing.mo', 'mo') : t('pricing.yr', 'yr')}</span>
              </div>
              {billing === 'yearly' && (
                <p className="text-blue-200 text-sm mt-2">
                  {t('pricing.save', 'Save ฿2,988/year')}
                </p>
              )}
            </div>

            <ul className="space-y-3 mb-8">
              {features.premium.map((f, i) => (
                <li key={i} className="flex items-center">
                  <svg className="w-5 h-5 text-yellow-300 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{f.name}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleSubscribe('premium')}
              disabled={subscription?.is_premium}
              className="w-full py-3 px-6 rounded-lg bg-white text-blue-700 font-semibold hover:bg-blue-50 transition disabled:opacity-50"
            >
              {subscription?.is_premium ? t('pricing.currentPlan', 'Current Plan') : t('pricing.upgradeNow', 'Upgrade Now')}
            </button>
          </div>
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-500">
            {t('pricing.noHidden', 'No hidden fees. Cancel anytime.')}{' '}
            <a href="mailto:support@contrack.com" className="text-blue-600 hover:underline">
              {t('pricing.contact', 'Contact us')}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
