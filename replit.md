# A3cend Learning Management System

## Overview
A3cend is an advanced AI-powered Learning Management System (LMS) designed to transform workforce development. It offers intelligent skill assessment, adaptive learning experiences, comprehensive learning paths, 360-degree assessments, coaching sessions, and personalized development plans. The platform aims to enhance organizational workforce development, improve engagement, and accelerate skill acquisition.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
A3cend utilizes a modern full-stack JavaScript architecture.

### UI/UX Decisions
The frontend employs React with TypeScript, Tailwind CSS, and shadcn/ui components for a professional and consistent user experience. The design features a modern dual-sidebar navigation layout with a consistent color theme (primary: #04aac4 teal, secondary: #fa6793 pink) derived from the A3cend brand. Key UI/UX improvements include:
- Redesigned dashboards for coaches and coaching companies, featuring organized layouts, quick stats, and responsive design.
- Enhanced card-based displays for coaches, coachees, and content, ensuring visual hierarchy and accessibility.
- Streamlined navigation with consolidated menus and consistent routing across user types.

### Technical Implementations
- **Frontend**: React with TypeScript, Tailwind CSS, shadcn/ui.
- **Backend**: Express.js with TypeScript, communicating via REST API.
- **Database**: PostgreSQL managed with Drizzle ORM for type-safe operations.
- **Authentication**: Session-based authentication with multi-role support (learners, coaches, administrators, content creators) and role-based access control.
- **Learning Management**: Structured learning paths, courses, webinars, and a content management system.
- **Assessment System**: 360-degree and self-assessments, competency framework (Lominger-based), and AI-powered analysis for reports.
- **Coaching Platform**: Session scheduling, coach-learner assignment, session notes, calendar integration, and an AI-powered coaching assistant for summarization, reflective questions, goal nudges, and weekly snapshots.
- **Development Planning**: Personalized plans with SMART goals and progress monitoring.
- **Invoice Management**: Comprehensive system for coaches and coaching companies, including PDF generation, email delivery, and integration with payment gateways.
- **Payment Gateways**: Integration with Stripe and Razorpay for payment collection, managed through a dedicated system with webhooks for real-time updates.
- **Data Flow**: Defined user journeys from registration to learning, assessment, and coaching, with clear data processing for insights and progress tracking.

### Feature Specifications
A3cend provides:
- Multi-role authentication and granular access control.
- Comprehensive learning content management and delivery.
- Advanced 360-degree and self-assessment capabilities with AI-driven insights.
- Full-fledged coaching platform with session management and AI assistance.
- Personalized development planning and progress tracking.
- Robust financial management for coaches and coaching companies including invoicing and payment gateway integrations.
- Seamless navigation and user experience across all modules, adapted for different user roles.

### System Design Choices
- **Client-Server Separation**: Clear distinction between frontend and backend for scalability.
- **Database Abstraction**: Drizzle ORM simplifies database interactions and ensures type safety.
- **Cloud-first Design**: Leverages cloud services for scalability and reliability.
- **Modular Architecture**: Components are designed for reusability and maintainability.
- **Unified Dashboard System**: Consistent navigation and user experience across all user types (coach, coaching company, learner, admin).

## External Dependencies

### Cloud Services
- **AWS S3**: For file storage of documents, images, and content.
- **Neon Database**: Serverless PostgreSQL hosting.
- **SendGrid**: Email delivery service for notifications and invoice delivery.

### Third-party APIs
- **OpenAI**: Used for AI-powered content analysis, session summarization, and intelligent recommendations within the coaching assistant.
- **Jitsi**: Integrated for video conferencing in coaching sessions.
- **Stripe**: Payment gateway for processing transactions.
- **Razorpay**: Payment gateway for processing transactions.

### Development Tools
- **Drizzle Kit**: For database migration and schema management.
- **Vite**: Build tool and development server.
- **TypeScript**: Ensures type safety across the entire stack.