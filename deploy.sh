#!/bin/bash
# ConTrack Deployment Script
# Run this on a fresh Ubuntu 22.04 server

set -e

echo "🏗️  ConTrack Deployment Script"
echo "================================"

# Update system
echo "📦 Updating system..."
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
echo "📦 Installing Node.js 18..."
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
echo "📦 Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

# Install Nginx
echo "📦 Installing Nginx..."
sudo apt install -y nginx

# Install PM2
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Setup database
echo "🗄️  Setting up database..."
sudo -u postgres psql -c "CREATE USER contrack WITH PASSWORD 'contrack_secure_password';"
sudo -u postgres psql -c "CREATE DATABASE contrack_production OWNER contrack;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE contrack_production TO contrack;"

# Create app directory
echo "📁 Setting up application..."
sudo mkdir -p /var/www/contrack
sudo chown $USER:$USER /var/www/contrack

# Copy files
cp -r . /var/www/contrack/
cd /var/www/contrack

# Setup backend
cd backend
npm ci --only=production

# Configure environment
cat > .env << EOF
PORT=5000
NODE_ENV=production
JWT_SECRET=$(openssl rand -hex 32)
JWT_EXPIRES_IN=7d
CORS_ORIGIN=https://yourdomain.com
DB_HOST=localhost
DB_PORT=5432
DB_NAME=contrack_production
DB_USER=contrack
DB_PASSWORD=contrack_secure_password
EOF

# Initialize database (switch to PostgreSQL first)
echo "🗄️  Initialize database schema..."
# node src/config/initDb.js  # Run manually after switching to PostgreSQL

cd ..

# Setup Nginx
echo "🌐 Configuring Nginx..."
sudo tee /etc/nginx/sites-available/contrack > /dev/null << 'EOF'
server {
    listen 80;
    server_name yourdomain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Frontend
    location / {
        root /var/www/contrack/frontend/build;
        try_files $uri $uri/ /index.html;
    }

    # API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Uploads
    location /uploads {
        alias /var/www/contrack/backend/uploads;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
EOF

sudo ln -sf /etc/nginx/sites-available/contrack /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx

# Start with PM2
echo "🚀 Starting application..."
cd /var/www/contrack
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Setup SSL with Let's Encrypt
echo "🔒 Setting up SSL..."
sudo apt install -y certbot python3-certbot-nginx
echo "Run: sudo certbot --nginx -d yourdomain.com"

# Setup firewall
echo "🔥 Configuring firewall..."
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Next steps:"
echo "1. Update DNS to point to this server's IP"
echo "2. Run: sudo certbot --nginx -d yourdomain.com"
echo "3. Update .env with your domain and JWT secret"
echo "4. Run database initialization"
echo "5. Access: https://yourdomain.com"
