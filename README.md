# Complaint Management System

**AI-Powered Smart Campus Complaint Management Platform**

A modern, production-grade web application that enables students to report campus issues anonymously, track complaint progress, and helps administrators resolve issues efficiently using AI-based analysis and smart dashboards. Supports **multi-college** deployment with college-scoped data isolation and optional **Firebase Firestore** cloud synchronization.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)

---

## ✨ Features

- **Anonymous Complaint Submission** – Students can submit complaints anonymously to protect their identity.
- **AI-Powered Analysis** – Automatic categorization, priority scoring, and sentiment detection.
- **Multi-College Support** – Each college registers independently with its own admin, students, and complaint space.
- **Admin-Controlled User Access** – Only admins can create student accounts with unique credentials.
- **Interactive Dashboards** – Real-time analytics with Chart.js visualizations for students and administrators.
- **Campus Heatmap** – Leaflet-based geographic heatmap showing complaint hotspots.
- **Complaint Tracking** – End-to-end lifecycle tracking from submission to resolution.
- **Cloud Database Ready** – Built-in Firebase Firestore synchronization layer for persisting data across devices.
- **Responsive Design** – Fully mobile-friendly SaaS-style clean and modern UI.

## 📁 Project Structure

```
complaint-management-system/
├── index.html              # Main entry point (SPA shell)
├── css/
│   └── styles.css          # Complete design system & component styles
├── js/
│   ├── app.js              # Application initializer & SPA router
│   ├── ai.js               # AI analysis engine (categorization, priority, sentiment)
│   ├── components.js       # Reusable UI components (navbar, modals, toasts)
│   ├── dashboard.js        # Dashboard charts & analytics (Chart.js)
│   ├── data.js             # Data store with multi-college & localStorage
│   ├── firebase-config.js  # Firebase configuration details
│   ├── firebase-sync.js    # Firebase data synchronization layer
│   ├── heatmap.js          # Leaflet heatmap integration
│   └── pages.js            # All page renderers (12 pages)
├── .gitignore
├── LICENSE
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge, or Safari)
- No build tools, Node.js, or server required to run locally!

### Run Locally (Offline / LocalStorage Mode)

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/complaint-management-system.git
   cd complaint-management-system
   ```

2. **Open in browser**
   ```bash
   # Simply open index.html in your browser, or use a local server:
   # With Python:
   python -m http.server 8000

   # With VS Code:
   # Install "Live Server" extension → Right-click index.html → "Open with Live Server"
   ```

3. **Visit** `http://localhost:8000` in your browser.

### Cloud Integration (Firebase Setup)

To use this app across different devices and persist data in the cloud:
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Setup a **Firestore Database** in Test Mode.
3. Register a Web App in Firebase and copy your configuration keys.
4. Open `js/firebase-config.js` and paste your config where indicated (`YOUR_API_KEY_HERE`, etc.).
5. The app will automatically sync local data to the cloud seamlessly!

### Quick Start Guide

1. **Admin:** Register your college at `#admin-register` using any valid email format.
2. **Admin:** Login → Go to "Manage Students" → Create student accounts.
3. **Students:** Login with credentials provided by admin → Submit complaints.

## 👥 User Roles

| Role | Access |
|------|--------|
| **Admin** | Register college, create students, manage complaints, view analytics, assign staff |
| **Student** | Login with admin-provided credentials, submit anonymous/identified complaints, track status |

## 🌐 Deployment

This is a fully static site — deploy it anywhere:

| Platform | How |
|----------|-----|
| **GitHub Pages** | Push to GitHub → Settings → Pages → Select `main` branch |
| **Netlify** | Drag & drop project folder at [netlify.com](https://www.netlify.com/) |
| **Vercel** | Import from GitHub at [vercel.com](https://vercel.com/) |

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

<p align="center">Built with ❤️ for smarter campuses</p>
