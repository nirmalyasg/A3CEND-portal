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

### AI-Powered Personalized Learning Integration (August 14, 2025)
Successfully integrated AI-powered personalized learning recommendations into the existing A3cend infrastructure without creating duplicate functionality:

**Enhanced Existing Infrastructure:**
- Extended user preferences schema with learning style, career goals, and content format preferences for AI personalization
- Added AI recommendation fields to existing development plans table (ai_recommendations, personalized_content)
- Integrated OpenAI-powered recommendation engine into existing assessment and development plan workflows
- Maintained compatibility with existing A3cend data structures and user flows

**AI-Powered Components:**
- Created `PersonalizedLearningRecommendations` component that leverages existing assessment insights
- Built `LearningPreferencesSection` for user profile enhancement without duplicating functionality
- Implemented AI recommendation API (`/api/personalized-learning`) with OpenAI integration
- Added user preferences management API for learning customization

**Seamless Integration:**
- Enhanced existing user profile page with learning preferences and AI recommendations
- Connected to existing assessment insights, development plans, and learning paths
- Maintained existing navigation and dashboard structure
- Integrated with current authentication and role-based access control

**Key Features Delivered:**
- **Guided Onboarding**: Multi-step setup process that collects learner preferences, career goals, and skill assessments
- **AI-Powered Personalization**: System generates customized learning journeys based on individual profiles and assessment results
- **Learning Path Generation**: Dynamic creation of personalized learning components including courses, assessments, coaching, and practice opportunities
- **Progress Analytics**: Comprehensive tracking of learning activities, engagement patterns, and skill development
- **Seamless Integration**: Non-disruptive implementation that works alongside existing LMS features

**System Status:** 
The enhanced learner onboarding workflow is fully operational. Learners can now complete guided setup during onboarding and subsequently use the system to generate personalized learning journeys and components based on their preferences, goals, and ongoing assessments. 

**Latest Update (August 14, 2025):**
Successfully completed comprehensive routing system migration and Learning Journey implementation:
- ✅ **Routing Migration**: Completely migrated from React Router to wouter across entire application
- ✅ **Learning Journey Flow**: Created comprehensive LearningJourneyFlow component with Profile → Assessments → Development → AI Insights → Recommendations pathway
- ✅ **Navigation Integration**: Added "Learning Journey" link in sidebar navigation with BookOpen icon
- ✅ **Database Integration**: Built learning components API that fetches real courses, webinars, and assessments from database
- ✅ **AI Enhancement**: Enhanced AI recommendations to use existing learning components rather than mock data
- ✅ **Error Resolution**: Fixed all React Router context errors, compilation issues, and syntax errors
- ✅ **System Compatibility**: Resolved TypeScript import/export issues and navigation compatibility

The step-wise AI-powered learning journey is now fully functional with wouter routing system, providing learners with an intuitive guided path through personalized learning experiences. All navigation components have been successfully migrated to wouter without losing functionality.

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