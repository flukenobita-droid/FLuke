# ConTrack - Construction Contract & Progress Payment Management System

> ระบบจัดการสัญญาก่อสร้างและเบิกเงินงวด สำหรับโครงการก่อสร้าง

## Features

| Feature | Status | Description |
|---------|--------|-------------|
| User Auth & Roles | ✅ | JWT auth with 5 roles (Owner, Contractor, Engineer, PM, Finance) |
| Purchase Orders | ✅ | Create, manage, digital signatures |
| BOQ & Drawings | ✅ | Bill of quantities with file uploads |
| Milestones | ✅ | Work milestones with payment stages |
| Work Progress | ✅ | Daily reports with GPS, photos, verification |
| Inspections | ✅ | Engineer review and approval workflow |
| Progress Payments | ✅ | Auto-calculate tax, retention, net amount |
| Financial Dashboard | ✅ | Real-time charts and cash flow |
| Communication | ✅ | Built-in messaging system |
| Audit Trail | ✅ | Complete activity logging |
| Multi-language | ✅ | English, Thai, Chinese |
| Dark Mode | ✅ | Toggle dark/light theme |
| Rate Limiting | ✅ | API protection |
| Input Validation | ✅ | Request validation |
| CSV Export | ✅ | Export payments and progress reports |
| Auto Backup | ✅ | Daily database backup |
| Deadline Alerts | ✅ | Auto-notify approaching deadlines |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Recharts, Lucide Icons |
| Backend | Node.js 18, Express.js |
| Database | SQLite (dev) / PostgreSQL (production) |
| Auth | JWT (JSON Web Tokens) |
| Security | Helmet, Rate Limiting, Input Validation |
| Deployment | Docker, PM2, Nginx |

## Quick Start (Windows)

```bash
# 1. Run setup
setup.bat

# 2. Start application
start-app.bat
```

Then open http://localhost:3000

## Quick Start (Linux/Mac)

```bash
# 1. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 2. Initialize database
cd ../backend && npm run db:init && npm run db:seed

# 3. Build frontend
cd ../frontend && npm run build

# 4. Start server
cd ../backend && npm start
```

## Docker Deployment

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## Production Deployment

### Option 1: Manual (Ubuntu 22.04)

```bash
# Run deployment script
chmod +x deploy.sh
sudo ./deploy.sh
```

### Option 2: Docker

```bash
docker-compose up -d
```

### Option 3: PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 5000 | Server port |
| NODE_ENV | development | Environment |
| JWT_SECRET | - | Secret key (change in production!) |
| JWT_EXPIRES_IN | 7d | Token expiry |
| CORS_ORIGIN | * | Allowed origins |

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/register | Register |
| GET | /api/auth/me | Get current user |

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/projects | List projects |
| POST | /api/projects | Create project |
| GET | /api/projects/:id | Get project |
| PUT | /api/projects/:id | Update project |

### Purchase Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/purchase-orders | List POs |
| POST | /api/purchase-orders | Create PO |
| PUT | /api/purchase-orders/:id | Update PO |
| POST | /api/purchase-orders/:id/sign | Digital signature |

### Milestones
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/milestones | List milestones |
| POST | /api/milestones | Create milestone |
| POST | /api/milestones/:id/submit | Submit for inspection |
| POST | /api/milestones/:id/review | Approve/reject |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/payments | List payments |
| GET | /api/payments/summary | Financial summary |
| POST | /api/payments/request | Request payment |
| POST | /api/payments/:id/approve | Approve payment |
| POST | /api/payments/:id/process | Process payment |

### Export
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/export/payments | Export payments CSV |
| GET | /api/export/progress | Export progress CSV |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard | Dashboard stats |
| GET | /api/reports | Generate reports |
| GET | /api/audit | Audit trail |
| GET | /api/messages | Get messages |
| POST | /api/messages | Send message |

## Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| owner@demo.com | demo123 | Project Owner |
| contractor@demo.com | demo123 | Contractor |
| engineer@demo.com | demo123 | Engineer |
| pm@demo.com | demo123 | Project Manager |
| finance@demo.com | demo123 | Finance |

## Project Structure

```
contrack/
├── backend/
│   ├── src/
│   │   ├── config/          # DB, init, seed
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/       # Auth, validation, rate limit
│   │   ├── routes/          # API routes
│   │   ├── services/        # Scheduler, utilities
│   │   └── server.js        # Main entry
│   ├── scripts/             # Backup script
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── context/         # Auth, Language
│   │   ├── i18n/            # Translations (EN, TH, CN)
│   │   ├── pages/           # Page components
│   │   ├── services/        # API service
│   │   └── App.js
│   └── package.json
├── docker-compose.yml
├── Dockerfile
├── deploy.sh
├── setup.bat
└── start-app.bat
```

## License

MIT
