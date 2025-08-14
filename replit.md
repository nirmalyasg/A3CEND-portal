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
- **Enhanced Learner Profiles**: Comprehensive learner profile system with career stage, learning preferences, professional aspirations, and completion tracking.
- **Personalized Learning Paths**: AI-generated dynamic learning journeys with adaptive rules, progress tracking, and insights-driven recommendations.
- **Learning Analytics**: Advanced analytics tracking learning journey progress, skill development, engagement patterns, and performance metrics.
- **Onboarding System**: Multi-step guided onboarding flow for learners with progress tracking and assistance features.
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
- **Enhanced Learner Onboarding**: Personalized multi-step onboarding workflow with profile setup, learning preferences, career goals, and skill assessments.
- **AI-Powered Personalized Learning Paths**: Dynamic learning journeys tailored to individual learner profiles, assessment results, and career aspirations.
- **Learning Recommendations Engine**: AI-driven recommendations for courses, assessments, coaching, and practice opportunities based on skill gaps and learning patterns.
- **Learning Journey Analytics**: Comprehensive tracking of learner progress, engagement patterns, skill development, and learning velocity.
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

## Recent Changes

### Enhanced Learner Onboarding & Personalized Learning Paths (August 14, 2025)
Successfully implemented a comprehensive AI-powered personalized learning system with the following components:

**Database Foundation:**
- Added 5 new database tables: onboarding_flow, learner_profiles, personalized_learning_paths, ai_insights, learning_analytics
- Implemented complete storage layer with type-safe operations using Drizzle ORM

**Backend API Implementation:**
- Created enhanced learner routes (`/api/enhanced-learner/*`) with comprehensive CRUD operations
- Implemented AI-powered recommendation engine for generating personalized learning paths
- Added learning analytics tracking and progress monitoring capabilities
- Successfully tested all API endpoints with real data creation and retrieval

**Frontend Onboarding Flow:**
- Built complete 5-step onboarding workflow: Welcome, Learning Preferences, Career Goals, Skills Assessment, Personalized Path
- Implemented React Router navigation with proper state management
- Created responsive, user-friendly interface using shadcn/ui components
- Added progress tracking and completion validation throughout the flow

**Enhanced Dashboard:**
- Developed personalized dashboard showing AI-generated learning paths, recommendations, and analytics
- Integrated real-time data fetching for onboarding progress, learner profiles, and learning paths
- Added visual progress indicators, learning analytics, and quick action panels
- Implemented responsive design with comprehensive user profile management

**Key Features Delivered:**
- **Guided Onboarding**: Multi-step setup process that collects learner preferences, career goals, and skill assessments
- **AI-Powered Personalization**: System generates customized learning journeys based on individual profiles and assessment results
- **Learning Path Generation**: Dynamic creation of personalized learning components including courses, assessments, coaching, and practice opportunities
- **Progress Analytics**: Comprehensive tracking of learning activities, engagement patterns, and skill development
- **Seamless Integration**: Non-disruptive implementation that works alongside existing LMS features

**System Status:** 
The enhanced learner onboarding workflow is fully operational. Learners can now complete guided setup during onboarding and subsequently use the system to generate personalized learning journeys and components based on their preferences, goals, and ongoing assessments. All core functionality has been tested and verified working correctly.

### Enhanced Learner Onboarding Implementation (January 2025)
**Status**: Phase 1 - Database Foundation Complete

**What was implemented:**
- ✅ Enhanced database schema with 5 new tables for personalized learning:
  - `learner_profiles`: Comprehensive learner profile with career stage, learning preferences, and aspirations
  - `personalized_learning_paths`: AI-generated dynamic learning journeys with adaptive rules
  - `learning_recommendations`: AI-powered content and skill recommendations
  - `learning_journey_analytics`: Progress tracking and engagement metrics
  - `onboarding_progress`: Multi-step onboarding workflow tracking
- ✅ Extended storage interface with 25+ new methods for enhanced learner features
- ✅ Complete database storage implementations for all new features
- ✅ Type-safe schema definitions with Zod validation

**Database Schema Highlights:**
- Learner profiles support career stages, learning styles, and professional goals
- Personalized learning paths include AI insights, adaptive rules, and progress tracking
- Learning recommendations feature AI reasoning, confidence scores, and feedback tracking
- Journey analytics capture comprehensive learning patterns and skill development
- Onboarding progress supports customizable multi-step flows with assistance tracking

**Next Steps for Phase 2:**
- API route implementation for enhanced learner features
- Frontend components for onboarding workflow
- AI recommendation engine integration
- Personalized learning path generation system