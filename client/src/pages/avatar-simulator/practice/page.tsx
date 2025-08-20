import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import img from "/images/scenarios/default-scenario.png";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
// Updated image fetching logic using direct naming
const getScenarioImage = (scenarioName: string): string => {
  const imageMap: { [key: string]: string } = {
    "Addressing Team Concerns":
      "/images/scenarios/addressing-team-concerns.png",
    "Addressing a Denied Salary or Promotion Request":
      "/images/scenarios/addressing-denied-salary.png",
    "Addressing a Peer Who Frequently Misses Team Deadlines":
      "/images/scenarios/missing-team-deadlines.png",
    "Asking for Support or Backup During a Busy Period":
      "/images/scenarios/teammate-collaboration.png",
    "Collaborating on a Cross-Functional Project with Tight Deadlines":
      "/images/scenarios/cross-functional-project.png",
    "Asking for Accommodations":
      "/images/scenarios/workplace-accommodations.png",
    "Clarifying Leave Policies or Compensation Structures":
      "/images/scenarios/leave-policies.png",
    "Clarifying Miscommunication in a One-on-One Meeting":
      "/images/scenarios/one-on-one-meeting.png",
    "Asking for Support During a Busy Period":
      "/images/scenarios/workplace-support.png",
  };

  return imageMap[scenarioName] || "/images/scenarios/default-scenario.png";
};

export default function PracticePage() {
  const [skills, setSkills] = useState<Record<string, any>[]>([]);
  const [scenarios, setScenarios] = useState<Record<string, any>[]>([]);
  const [filteredScenarios, setFilteredScenarios] = useState<
    Record<string, any>[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const skillFilter = searchParams.get("skill");

  useEffect(() => {
    let mounted = true;
    let controller = new AbortController();

    const fetchData = async () => {
      try {
        setIsLoading(true);
        // Only fetch scenarios, no need for skills since we're removing categories
        const scenariosResponse = await fetch(
          `/api/avatar/get-scenarios`,
          {
            signal: controller.signal,
          },
        );

        const scenariosData = await scenariosResponse.json();

        if (!mounted) return;

        if (scenariosData.success) {
          const normalizedScenarios = scenariosData.scenarios.map((s) => ({
            id: s.id,
            skillId: s.skill_id || s.skillId,
            name: s.name,
            description: s.description || "",
            context: s.context || "",
            instructions: s.instructions || "",
            difficulty: s.difficulty || "STANDARD",
            knowledgeId: s.knowledge_id || s.knowledgeId || "",
            image: s.image || "/demo.png",
          }));
          setScenarios(normalizedScenarios);
          setFilteredScenarios(normalizedScenarios);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, []);

  // Removed skill filtering since we're showing all scenarios
  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center items-center h-screen">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="min-h-screen bg-white">
          <div className="container mx-auto px-6 py-8 max-w-7xl">
            {/* Simplified Header */}
            <div className="mb-10">
              <Link
                to="/avatar/dashboard"
                className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4 font-medium"
              >
                ← Back to Dashboard
              </Link>
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Practice Scenarios</h1>
              <p className="text-lg text-gray-600">
                Choose a scenario to practice and improve your communication skills with AI partners
              </p>
            </div>

            {/* Removed categories section */}

            {/* Updated Scenarios Section - No Images */}
            <div>
              {filteredScenarios.length > 0 && (
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-semibold text-gray-900">Available Scenarios</h2>
                  <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {filteredScenarios.length} scenario{filteredScenarios.length !== 1 ? 's' : ''}
                  </span>
                </div>
              )}
              
              {filteredScenarios.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                    <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3">No scenarios available</h3>
                  <p className="text-gray-500">Check back later for new practice scenarios.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredScenarios.map((scenario, index) => {
                    const colors = [
                      'from-blue-500 to-blue-600',
                      'from-purple-500 to-purple-600', 
                      'from-green-500 to-green-600',
                      'from-orange-500 to-orange-600',
                      'from-pink-500 to-pink-600',
                      'from-indigo-500 to-indigo-600'
                    ];
                    const colorClass = colors[index % colors.length];
                    
                    return (
                      <Card key={scenario.id} className="group hover:shadow-xl transition-all duration-300 border-0 overflow-hidden bg-white">
                        {/* Gradient Header */}
                        <div className={`h-32 bg-gradient-to-br ${colorClass} relative`}>
                          <div className="absolute inset-0 bg-black/10"></div>
                          <div className="absolute top-4 left-4">
                            <Badge variant="secondary" className="bg-white/90 text-gray-800 font-medium">
                              {scenario.difficulty || "Beginner"}
                            </Badge>
                          </div>
                          <div className="absolute bottom-4 right-4">
                            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                            </div>
                          </div>
                        </div>
                        
                        {/* Content */}
                        <div className="p-6">
                          <h3 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2 leading-tight">
                            {scenario.name}
                          </h3>
                          <p className="text-gray-600 text-sm mb-6 line-clamp-3 leading-relaxed">
                            {scenario.description}
                          </p>
                          <Link
                            to={`/avatar/practice/avatar-select?scenarioId=${scenario.id}`}
                            className="block"
                          >
                            <Button 
                              className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 transition-colors"
                            >
                              Start Practice →
                            </Button>
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
