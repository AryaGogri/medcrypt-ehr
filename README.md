# 🔐 MedCrypt EHR

### Secure Medical Report Sharing & Integrity Verification System

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/Status-Academic_Project-success?style=for-the-badge)

---

## 📖 Overview

MedCrypt EHR is a full-stack Electronic Health Record security prototype designed to explore secure medical report sharing, encrypted document storage and data integrity verification using modern cryptographic techniques.

The application demonstrates how encryption, hashing and role-based access control can help protect sensitive medical information from unauthorized access and tampering.

## 🎯 Project Objectives

- Protect the confidentiality of medical records.
- Enable controlled sharing of medical reports.
- Detect unauthorized modification of documents.
- Implement patient-controlled access permissions.
- Demonstrate practical applications of cryptography and network security.

## ✨ Key Features

- **Secure Document Encryption:** AES-256-GCM encryption for medical reports.
- **Key Protection:** RSA-OAEP-2048 for protecting symmetric encryption keys.
- **Integrity Verification:** SHA-256 hashing for document integrity verification.
- **Metadata Authentication:** HMAC-SHA-256 for detecting metadata tampering.
- **Role-Based Access Control:** Separate access permissions for patients, doctors and administrators.
- **Permission Management:** Time-limited access and patient-controlled revocation.
- **Containerization:** Docker configuration for application deployment.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express.js |
| Cryptography | AES-256-GCM, RSA-OAEP-2048 |
| Hashing | SHA-256, HMAC-SHA-256 |
| Deployment Configuration | Docker, Render |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Patient / Doctor / Administrator] --> B[React Frontend]
    B --> C[Backend API]
    C --> D[Role-Based Access Control]
    D --> E[Cryptographic Processing]
    E --> F[AES-256-GCM Encryption]
    E --> G[RSA Key Protection]
    E --> H[SHA-256 Integrity Verification]
    F --> I[Encrypted Document Storage]
    G --> I
    H --> J[Verification Metadata]
```

## 🔒 Cryptographic Techniques

| Algorithm | Purpose |
|---|---|
| AES-256-GCM | Authenticated encryption of medical documents |
| RSA-OAEP-2048 | Protection of document encryption keys |
| SHA-256 | Document integrity verification |
| HMAC-SHA-256 | Metadata authentication |

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Configured database and environment variables

### 1. Clone the repository

```bash
git clone https://github.com/AryaGogri/medcrypt-ehr.git
cd medcrypt-ehr
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Create a local `.env` file using the provided `.env.example` template.

Configure the required database, authentication and security settings for your development environment.

### 4. Start the application

Check the available scripts:

```bash
npm run
```

If the development script is available, run:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

## 📂 Project Structure

```text
medcrypt-ehr/
├── database/
├── docs/
├── scripts/
├── server/
├── src/
├── .env.example
├── .gitignore
├── Dockerfile
├── render.yaml
├── server.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 📚 Learning Outcomes

- Practical implementation of cryptographic algorithms.
- Full-stack application development.
- Secure document management.
- Authentication and authorization concepts.
- Data integrity verification.
- API development and containerization.

## 🔮 Future Enhancements

- Automated security and integrity testing.
- Advanced audit logging.
- Multi-factor authentication.
- Cloud-based encrypted storage.
- Automated key rotation.
- Continuous integration and deployment.

## ⚠️ Disclaimer

MedCrypt EHR is an academic prototype developed for educational purposes. It is not a certified or production-ready healthcare platform.

Use synthetic medical records for testing and demonstrations. Independent security testing and applicable regulatory compliance are required before real-world deployment.

## 👨‍💻 Author

**Arya Gogri**

B.Tech Information Technology  
Shah & Anchor Kutchhi Engineering College, Mumbai

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github)](https://github.com/AryaGogri)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/aryagogri/)

---

⭐ If you find this project interesting, consider starring the repository!
