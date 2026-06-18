# CRM Frontend

[![React](https://img.shields.io/badge/React-19.0.0-blue)](https://reactjs.org)
[![Vite](https://img.shields.io/badge/Vite-6.2.0-646CFF)](https://vitejs.dev)
[![License](https://img.shields.io/badge/license-ISC-blue.svg)](LICENSE)

A modern, responsive CRM frontend application built with React, Redux Toolkit, and Vite.

## 🚀 Features

- **Dashboard** - Real-time analytics and insights
- **User Management** - Complete user administration
- **Lead Management** - Track and convert leads
- **Appointment Scheduling** - Calendar-based appointment system
- **Task Management** - Assign and track tasks
- **Real-time Chat** - Socket.IO powered messaging
- **Attendance Tracking** - Employee attendance with live location
- **Call Management** - VoIP integration with call logging
- **Reports & Analytics** - Comprehensive reporting with charts
- **Query Management** - Customer query tracking
- **BDM Tracker** - Business Development Manager tracking
- **Live Location** - Real-time location tracking with Leaflet maps

## 🛠️ Tech Stack

- **Framework:** React 19
- **Build Tool:** Vite 6
- **State Management:** Redux Toolkit
- **Routing:** React Router DOM v7
- **Styling:** Bootstrap 5 + Styled Components
- **Real-time:** Socket.IO Client
- **Charts:** Recharts
- **Maps:** Leaflet + React Leaflet
- **Animations:** Framer Motion + GSAP
- **Forms:** React Hook Form
- **HTTP Client:** Axios
- **Testing:** Vitest + React Testing Library

## 📦 Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start development server
npm run dev
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run linter
npm run lint
```

## 📝 Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:5000
VITE_SOCKET_URL=http://localhost:5000
```

## 🏗️ Project Structure

```
frontend/
├── public/              # Static assets
├── src/
│   ├── api/            # API service layer
│   ├── assets/         # Images, fonts, etc.
│   ├── components/     # Reusable components
│   ├── config/         # Configuration files
│   ├── constants/      # App constants
│   ├── contexts/       # React contexts
│   ├── hooks/          # Custom React hooks
│   ├── pages/          # Page components
│   ├── services/       # Business logic services
│   ├── store/          # Redux store and slices
│   ├── styles/         # Global styles
│   ├── test/           # Test files
│   ├── user/           # User-specific components
│   ├── utils/          # Utility functions
│   ├── App.jsx         # Main app component
│   └── main.jsx        # Entry point
├── index.html          # HTML template
├── vite.config.js      # Vite configuration
└── package.json        # Dependencies
```

## 📱 Key Pages

### Dashboard
- Real-time statistics and analytics
- Quick access to key metrics
- Recent activity feed

### Appointments
- Calendar view for appointments
- Create, edit, and delete appointments
- Appointment reminders and notifications

### Leads
- Lead pipeline management
- Lead conversion tracking
- Lead assignment and follow-ups

### Tasks
- Task creation and assignment
- Priority-based task management
- Task status tracking

### Messages
- Real-time chat interface
- Message notifications
- Conversation history

### Attendance
- Employee check-in/check-out
- Attendance summary and reports
- Live location tracking

### Calls
- VoIP call interface
- Call history and logs
- Call statistics and analytics

### Reports
- Attendance reports
- Task completion reports
- Lead conversion reports
- Export to Excel/PDF

## 🎨 UI Components

The application uses a combination of:
- **Bootstrap 5** for responsive layout
- **Styled Components** for custom styling
- **Lucide React** for modern icons
- **React Icons** for additional icon sets
- **Framer Motion** for smooth animations
- **GSAP** for advanced animations

## 🔌 API Integration

The frontend communicates with the backend via:
- **REST API** - Standard CRUD operations
- **Socket.IO** - Real-time updates for messages and notifications
- **Axios** - HTTP client with interceptors for auth

## 🗺️ Maps Integration

Live location tracking powered by:
- **Leaflet** - Open-source mapping library
- **React Leaflet** - React components for Leaflet
- Real-time marker updates
- Custom map markers and popups

## 📊 State Management

Redux Toolkit slices for:
- Authentication state
- User data
- Leads
- Tasks
- Appointments
- Messages
- Attendance
- Calls

## 🔒 Authentication

- JWT-based authentication
- Token stored in localStorage
- Automatic token refresh
- Protected routes with auth guards
- Role-based access control

## 🚀 Build & Deployment

### Development Build

```bash
npm run dev
```

### Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

The project includes a `vercel.json` configuration for seamless deployment.

## 🎯 Performance Optimization

- **Code Splitting** - Route-based lazy loading
- **Asset Optimization** - Vite's built-in optimization
- **Image Optimization** - Lazy loading images
- **Memoization** - React.memo and useMemo hooks
- **Virtual Scrolling** - For large lists

## 🌐 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 🙏 Acknowledgments

- React team
- Vite team
- Redux team
- All open-source contributors

---

**Built with ❤️ using React and Vite**
