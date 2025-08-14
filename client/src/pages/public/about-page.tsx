import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowRight, Users, Globe, Award, Target, Heart, 
  Lightbulb, TrendingUp, Brain, CheckCircle, Star
} from "lucide-react";
import { Link } from "react-router-dom";

const AboutPage = () => {
  const values = [
    {
      icon: <Brain className="h-8 w-8 text-[#fa6793]" />,
      title: "AI-Enhanced Learning",
      description: "We leverage artificial intelligence to create personalized learning experiences that adapt to individual needs, learning styles, and skill development goals through intelligent assessments."
    },
    {
      icon: <Target className="h-8 w-8 text-[#04aac4]" />,
      title: "Data-Driven Development",
      description: "Our platform provides comprehensive 360-degree assessments and analytics to deliver actionable insights for skill development and performance improvement."
    },
    {
      icon: <Users className="h-8 w-8 text-[#fa6793]" />,
      title: "Integrated Coaching",
      description: "We seamlessly integrate human coaching expertise with AI-powered assessments to provide comprehensive workforce development solutions and personalized learning paths."
    },
    {
      icon: <Lightbulb className="h-8 w-8 text-[#04aac4]" />,
      title: "Continuous Innovation",
      description: "We continuously evolve our platform with cutting-edge learning technologies, assessment methodologies, and coaching frameworks to stay ahead of industry needs."
    }
  ];

  const team = [
    {
      name: "Dr. Sarah Johnson",
      role: "Chief Executive Officer",
      bio: "Former McKinsey partner and organizational psychology PhD with 15+ years in leadership development and executive coaching.",
      image: "https://images.unsplash.com/photo-1494790108755-2616b612b93c?w=300&h=300&fit=crop&crop=face",
      credentials: ["PhD Organizational Psychology", "ICF Master Certified Coach", "Former McKinsey Partner"]
    },
    {
      name: "Michael Rodriguez",
      role: "Chief Technology Officer",
      bio: "AI and machine learning expert who previously led engineering teams at Google and Salesforce, bringing 12 years of enterprise software experience.",
      image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=face",
      credentials: ["MS Computer Science Stanford", "Former Google AI Lead", "Forbes 30 Under 30"]
    },
    {
      name: "Dr. Jennifer Chen",
      role: "Chief Learning Officer",
      bio: "Renowned coaching researcher and practitioner with expertise in assessment design and competency frameworks, published author of 3 coaching books.",
      image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300&h=300&fit=crop&crop=face",
      credentials: ["PhD Learning Sciences", "Author of 3 Coaching Books", "ICF Board Member"]
    },
    {
      name: "David Park",
      role: "Chief Product Officer",
      bio: "Product innovation leader with experience at Zoom and LinkedIn, specializing in user experience design for professional development platforms.",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=face",
      credentials: ["MBA Harvard Business School", "Former LinkedIn Product Lead", "UX Design Expert"]
    }
  ];

  const milestones = [
    {
      year: "2020",
      title: "Platform Founded",
      description: "A3cend LMS was founded with a vision to transform workforce development through AI-powered learning and assessment technology."
    },
    {
      year: "2021",
      title: "First Learning Paths",
      description: "Launched our intelligent learning path system with personalized skill development recommendations."
    },
    {
      year: "2022",
      title: "360-Degree Assessments",
      description: "Introduced comprehensive 360-degree assessment framework with AI-powered analysis and reporting."
    },
    {
      year: "2023",
      title: "Enterprise Integration",
      description: "Expanded to serve Fortune 500 companies with integrated coaching and learning management solutions."
    },
    {
      year: "2024",
      title: "AI-Powered Insights",
      description: "Launched advanced AI analytics for skill gap analysis and personalized development planning."
    },
    {
      year: "2025",
      title: "Comprehensive Platform",
      description: "Achieved full-featured LMS with integrated coaching, assessments, learning paths, and workforce analytics."
    }
  ];

  const stats = [
    { number: "85%", label: "Higher Engagement", sublabel: "Compared to traditional LMS" },
    { number: "72%", label: "Completion Rates", sublabel: "Average course completion" },
    { number: "3x", label: "Faster Development", sublabel: "Skill acquisition speed" },
    { number: "92%", label: "ROI Improvement", sublabel: "Training effectiveness" }
  ];

  const recognition = [
    {
      title: "Best AI-Powered Platform 2024",
      organization: "Coaching Industry Awards",
      description: "Recognized for innovation in AI-driven coaching insights"
    },
    {
      title: "Top HR Technology Solution",
      organization: "HR Tech Excellence Awards",
      description: "Leading platform for enterprise coaching programs"
    },
    {
      title: "Innovation in Learning & Development",
      organization: "L&D Innovation Summit",
      description: "Outstanding contribution to professional development technology"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/public" className="flex-shrink-0">
                <h1 className="text-2xl font-bold text-gray-900">A3cend</h1>
              </Link>
              <div className="hidden md:block">
                <div className="ml-10 flex items-baseline space-x-4">
                  <Link to="/public/features" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Features</Link>
                  <Link to="/public/pricing" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Pricing</Link>
                  <Link to="/public/about" className="text-[#04aac4] px-3 py-2 rounded-md text-sm font-medium">About</Link>
                  <Link to="/public/contact" className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">Contact</Link>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/auth">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link to="/auth">
                <Button className="bg-[#04aac4] hover:bg-[#036a79]">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-4">
            Our Story & Mission
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
            Transforming Workforce Development Through
            <span className="text-[#04aac4]"> AI-Powered Learning</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            A3cend is an advanced AI-powered Learning Management System designed to transform 
            workforce development through intelligent skill assessment and adaptive learning experiences. 
            We combine human expertise with artificial intelligence to create personalized learning 
            journeys that are both deeply engaging and measurably effective.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" className="bg-[#04aac4] hover:bg-[#036a79]">
                Join Our Mission
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/public/contact">
              <Button variant="outline" size="lg" className="border-[#04aac4] text-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                Partner With Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Our Impact in Numbers
            </h2>
            <p className="text-lg text-gray-600">
              Measurable results that demonstrate our commitment to coaching excellence
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold text-[#04aac4] mb-2">{stat.number}</div>
                <div className="text-lg font-semibold text-gray-900 mb-1">{stat.label}</div>
                <div className="text-sm text-gray-600">{stat.sublabel}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Our Core Values
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              These values guide everything we do, from product development to customer relationships, 
              ensuring we stay true to our mission of empowering human potential.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {values.map((value, index) => (
              <Card key={index} className="h-full hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      {value.icon}
                    </div>
                    <CardTitle className="text-xl">{value.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-gray-600 leading-relaxed">
                    {value.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Our Journey
            </h2>
            <p className="text-lg text-gray-600">
              From startup to global platform - key milestones in our growth story
            </p>
          </div>
          <div className="relative">
            <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-1 bg-[#04aac4]/20"></div>
            <div className="space-y-12">
              {milestones.map((milestone, index) => (
                <div key={index} className={`flex items-center ${index % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className={`w-1/2 ${index % 2 === 0 ? 'pr-8 text-right' : 'pl-8'}`}>
                    <Card className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6">
                        <div className="text-2xl font-bold text-[#04aac4] mb-2">{milestone.year}</div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">{milestone.title}</h3>
                        <p className="text-gray-600">{milestone.description}</p>
                      </CardContent>
                    </Card>
                  </div>
                  <div className="relative flex items-center justify-center w-8">
                    <div className="w-4 h-4 bg-[#04aac4] rounded-full border-4 border-white shadow-lg"></div>
                  </div>
                  <div className="w-1/2"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Meet Our Leadership Team
            </h2>
            <p className="text-lg text-gray-600">
              Experienced leaders combining deep coaching expertise with cutting-edge technology
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {team.map((member, index) => (
              <Card key={index} className="h-full hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    <img 
                      src={member.image} 
                      alt={member.name}
                      className="w-20 h-20 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-1">{member.name}</h3>
                      <p className="text-[#04aac4] font-medium mb-3">{member.role}</p>
                      <p className="text-gray-600 text-sm mb-4 leading-relaxed">{member.bio}</p>
                      <div className="space-y-1">
                        {member.credentials.map((credential, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs mr-2 mb-1">
                            {credential}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Recognition Section */}
      <section className="py-20 bg-gradient-to-r from-[#04aac4] to-[#036a79]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">
              Industry Recognition
            </h2>
            <p className="text-xl text-blue-100">
              Honored by leading organizations for innovation and excellence in coaching technology
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {recognition.map((award, index) => (
              <Card key={index} className="bg-white/10 border-white/20 text-center">
                <CardContent className="p-6">
                  <div className="flex justify-center mb-4">
                    <Award className="h-12 w-12 text-yellow-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{award.title}</h3>
                  <p className="text-blue-100 text-sm mb-2">{award.organization}</p>
                  <p className="text-blue-100 text-xs">{award.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Vision Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">
            Looking Forward
          </h2>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            We envision a world where every professional has access to personalized, AI-enhanced 
            coaching that accelerates their growth and maximizes their potential. Through continuous 
            innovation and partnership with the global coaching community, we're building the future 
            of professional development - one coaching relationship at a time.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-[#04aac4]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Target className="h-8 w-8 text-[#04aac4]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Global Accessibility</h3>
              <p className="text-sm text-gray-600">Making world-class coaching accessible to every professional, everywhere</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-[#fa6793]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lightbulb className="h-8 w-8 text-[#fa6793]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Continuous Innovation</h3>
              <p className="text-sm text-gray-600">Advancing AI and coaching methodologies to create better outcomes</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-[#04aac4]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-8 w-8 text-[#04aac4]" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Measurable Impact</h3>
              <p className="text-sm text-gray-600">Demonstrating the ROI and effectiveness of every coaching intervention</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-[#04aac4]">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white mb-4">
            Join the A3cend Community
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Be part of the coaching revolution. Whether you're a professional coach looking to 
            enhance your practice or an organization seeking to transform your workforce, 
            we're here to support your journey.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="bg-white text-[#04aac4] hover:bg-gray-100">
                Start Your Journey
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/public/contact">
              <Button size="lg" variant="outline" className="text-white border-white hover:bg-white hover:text-[#04aac4]">
                Partnership Opportunities
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-semibold mb-4">A3cend</h3>
              <p className="text-gray-400">
                Transforming lives through intelligent coaching technology and human expertise.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/features" className="hover:text-white">Features</Link></li>
                <li><Link to="/public/pricing" className="hover:text-white">Pricing</Link></li>
                <li><a href="#" className="hover:text-white">API</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/public/about" className="hover:text-white">About</Link></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Press</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">Help Center</a></li>
                <li><Link to="/public/contact" className="hover:text-white">Contact</Link></li>
                <li><a href="#" className="hover:text-white">Privacy</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 A3cend. All rights reserved. Empowering growth through intelligent coaching.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AboutPage;