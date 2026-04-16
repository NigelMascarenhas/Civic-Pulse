# CivicPulse Backend API

RESTful API backend for CivicPulse - A civic issue reporting platform built with Node.js, Express, MongoDB, and TypeScript.

## 🚀 Features

- **Authentication & Authorization** - JWT-based auth with role-based access control
- **Report Management** - Create, read, update, delete civic issue reports
- **Image Upload** - Cloudinary integration for image storage
- **Community Features** - Posts, comments, upvoting system
- **Gamification** - Points, badges, and leaderboards
- **Real-time Updates** - Status tracking and notifications

## 📋 Prerequisites

- Node.js >= 18.x
- MongoDB >= 5.x (local or MongoDB Atlas)
- Cloudinary account (for image uploads)

## 🛠️ Installation

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Setup

Create a `.env` file in the backend directory:

```bash
cp env-template.txt .env
```

Update `.env` with your actual values:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/civicpulse
JWT_SECRET=your_super_secret_key_change_in_production
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
NODE_ENV=development
```

### 3. Start MongoDB

Make sure MongoDB is running locally:

```bash
# Using Homebrew (macOS)
brew services start mongodb-community

# Using systemd (Linux)
sudo systemctl start mongod

# Or use MongoDB Atlas (cloud)
```

### 4. Seed Initial Data

Create initial badges:

```bash
npm run seed:badges
```

### 5. Run Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## 📚 API Documentation

### Base URL

```
http://localhost:3000/api
```

### Authentication Endpoints

#### POST `/auth/signup`

Register a new user

**Request Body:**

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "fullName": "John Doe",
    "email": "john@example.com",
    "points": 10
  }
}
```

#### POST `/auth/login`

Login user

**Request Body:**

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

#### GET `/auth/me` (Protected)

Get current user

**Headers:**

```
Authorization: Bearer <token>
```

### Report Endpoints

#### GET `/reports`

Get all reports (with pagination and filters)

**Query Parameters:**

- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status (Pending, In Progress, Resolved)
- `severity` (string): Filter by severity
- `search` (string): Search in title/description

#### POST `/reports` (Protected)

Create new report

**Headers:**

```
Content-Type: multipart/form-data
Authorization: Bearer <token>
```

**Form Data:**

- `image` (file): Report image
- `title` (string): Report title
- `description` (string): Report description
- `location` (string): Location address
- `coordinates` (JSON): { lat: number, lng: number }
- `severity` (string): Low | Medium | High | Critical

#### GET `/reports/:id`

Get single report

#### POST `/reports/:id/upvote` (Protected)

Upvote a report

### Community Endpoints

#### GET `/community/posts`

Get all community posts

#### POST `/community/posts` (Protected)

Create new post

**Request Body:**

```json
{
  "title": "Post title",
  "description": "Post content",
  "tags": ["tag1", "tag2"]
}
```

#### POST `/community/posts/:id/upvote` (Protected)

Upvote a post

#### GET `/community/posts/:id/comments`

Get post comments

#### POST `/community/posts/:id/comments` (Protected)

Add comment to post

### Rewards Endpoints

#### GET `/rewards/balance` (Protected)

Get user points and badges

#### GET `/rewards/leaderboard`

Get points leaderboard

**Query Parameters:**

- `period` (string): monthly | alltime
- `limit` (number): Number of users

#### GET `/rewards/history` (Protected)

Get user points transaction history

### User Endpoints

#### GET `/users/profile` (Protected)

Get user profile

#### PUT `/users/profile` (Protected)

Update user profile

**Request Body:**

```json
{
  "fullName": "New Name",
  "email": "newemail@example.com",
  "phone": "+1234567890"
}
```

#### POST `/users/avatar` (Protected)

Upload user avatar

**Form Data:**

- `image` (file): Avatar image

#### PUT `/users/password` (Protected)

Change password

**Request Body:**

```json
{
  "currentPassword": "oldpass",
  "newPassword": "newpass"
}
```

## 🎮 Points System

Users earn points for various actions:

- Signup bonus: **10 points**
- Report submitted: **1 point**
- AI verified genuine: **5 points**
- Severity bonus: **2-20 points** (based on severity)
- Report resolved: **10 points**
- Upvote issue: **1 point**
- Confirm resolution: **3 points**
- Post created: **2 points**

## 🏆 Badges

Badges are automatically awarded when criteria are met:

- **Civic Hero** - 100+ points
- **Top Reporter** - 10+ reports submitted
- **Community Helper** - 50+ votes cast
- **Problem Solver** - 5+ reports resolved

## 🔒 Security Features

- JWT authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation and sanitization
- CORS configuration
- Helmet.js security headers

## 📊 Database Models

- **User** - User accounts and profiles
- **Report** - Civic issue reports
- **Post** - Community posts
- **Comment** - Comments on posts/reports
- **Badge** - Achievement badges
- **PointsTransaction** - Points history

## 🐛 Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

## 📝 Scripts

```bash
# Development
npm run dev

# Build
npm run build

# Production
npm start

# Seed badges
npm run seed:badges

# Seed test data
npm run seed:test
```

## 🚢 Deployment

1. Set `NODE_ENV=production` in environment
2. Update `MONGODB_URI` with production database
3. Configure Cloudinary with production credentials
4. Update CORS origins in `src/server.ts`
5. Run `npm run build`
6. Run `npm start`

## 📞 Support

For issues or questions, please open an issue in the repository.

## 📄 License

ISC
