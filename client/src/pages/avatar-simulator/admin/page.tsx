
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import DashboardLayout from '@/components/layout/dashboard-layout';

export default function AdminPage() {
  const [skills, setSkills] = useState<Record<string,any>[]>([]);
  const [scenarios, setScenarios] = useState<Record<string,any>[]>([]);
  const [activeTab, setActiveTab] = useState("skills");
  const { data, isLoading } = useQuery({
    queryKey: ["/api/avatar/get-skills"],
    queryFn: async () => {
      const response = await apiRequest(`/api/avatar/get-skills`);
      return response.data;
    },
  });
  const { data: scenariosData, isLoading: scenariosLoading } = useQuery({
    queryKey: ["/api/avatar/get-scenarios"],
    queryFn: async () => {
      const response = await apiRequest(`/api/avatar/get-scenarios`);

      return response.data;
    },
  });
  useEffect(() => {
    data && setSkills(data?.skills);
    scenariosData && setScenarios(scenariosData?.scenarios);
  }, [data, scenariosData]);

  // Function to get color based on difficulty
  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toUpperCase()) {
      case "CRITICAL":
        return "danger";
      case "BLUNT":
        return "warning";
      case "ENTHUSIASTIC":
        return "success";
      case "EMPATHETIC":
        return "secondary";
      case "CURIOUS":
        return "primary";
      default:
        return "default";
    }
  };

  return (
    <DashboardLayout>
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>

      <div className="flex mb-6 gap-4">
        <Button
          variant={activeTab === "skills" ? "default" : "outline"}
          onClick={() => setActiveTab("skills")}
        >
          Skills
        </Button>
        <Button
          variant={activeTab === "skills" ? "default" : "outline"}
          onClick={() => setActiveTab("scenarios")}
        >
          Scenarios
        </Button>
      </div>

      {isLoading || scenariosLoading ? (
        <div className="flex justify-center items-center h-64">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          {activeTab === "skills" && (
            <div className="grid grid-cols-1 gap-4">
              <>
                {!skills || !skills?.length ? (
                  <div className="flex justify-center items-center h-64">
                    <p>No skills available</p>
                  </div>
                ) : (
                  <>
                    {skills?.map((skill) => (
                      <Card key={skill?.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-xl font-semibold">
                              {skill?.name || ""}
                            </h3>
                            <p className="text-default-500">
                              {skill?.description || ""}
                            </p>
                          </div>
                          <Badge color="primary">{skill?.id || ""}</Badge>
                        </div>
                        <Separator className="my-3" />
                        <div>
                          <h4 className="text-md font-medium mb-2">
                            Scenarios:
                          </h4>
                          <div className="space-y-2">
                            {scenarios
                              .filter(
                                (scenario) => scenario?.skillId === skill?.id,
                              )
                              .map((scenario) => (
                                <div
                                  key={scenario?.id}
                                  className="pl-4 border-l-2 border-default-200"
                                >
                                  <span className="font-medium">
                                    {scenario?.name}
                                  </span>
                                  <span className="ml-2">
                                    <Badge
                                      color={getDifficultyColor(
                                        scenario?.difficulty,
                                      )}
                                    >
                                      {scenario?.difficulty || "STANDARD"}
                                    </Badge>
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </>
                )}
              </>
            </div>
          )}

          {activeTab === "scenarios" && (
            <>
              {!scenarios || !scenarios?.length ? (
                <div className="flex justify-center items-center h-64">
                  <p>No scenarios available</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4">
                    {scenarios?.map((scenario) => {
                      const relatedSkill = skills.find(
                        (skill) => skill.id === scenario.skillId,
                      );
                      return (
                        <Card key={scenario.id} className="p-4">
                          <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
                            <div>
                              <h3 className="text-xl font-semibold">
                                {scenario.name}
                              </h3>
                              <p className="text-default-500">
                                {scenario.description}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge color="primary">
                                {relatedSkill?.name || "Unknown Skill"}
                              </Badge>
                              <Badge
                                color={getDifficultyColor(scenario.difficulty)}
                              >
                                {scenario.difficulty || "STANDARD"}
                              </Badge>
                            </div>
                          </div>
                          <Separator className="my-3" />
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <h4 className="text-md font-medium">Context:</h4>
                              <p>{scenario.context}</p>
                            </div>
                            <div>
                              <h4 className="text-md font-medium">
                                Instructions:
                              </h4>
                              <p>{scenario.instructions}</p>
                            </div>
                          </div>
                          <div className="mt-3">
                            <p className="text-sm text-default-400">
                              Knowledge ID: {scenario.knowledgeId}
                            </p>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
      </DashboardLayout>
);
}
