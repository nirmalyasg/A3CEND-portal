import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/layout/dashboard-layout";

interface Scenario {
  id: string;
  name: string;
  description: string;
  context: string;
  difficulty: string;
}

export default function PreSessionPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const scenarioId = searchParams.get("scenarioId");
  const avatarId = searchParams.get("avatarId");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScenario = async () => {
      try {
        const response = await fetch(
          `/api/avatar/get-scenarios?scenarioId=${scenarioId}`,
        );
        const data = await response.json();
        if (data.scenarios && data.scenarios.length > 0) {
          setScenario(data.scenarios[0]);
        }
      } catch (error) {
        console.error("Error fetching scenario:", error);
      } finally {
        setLoading(false);
      }
    };

    if (scenarioId) {
      fetchScenario();
    }
  }, [scenarioId]);

  const startSession = () => {
    navigate(
      `/avatar/practice/session?scenarioId=${scenarioId}&avatarId=${avatarId}&autostart=true`,
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">Loading scenario details...</div>
      </div>
    );
  }

  if (!scenario) {
    return (
      <DashboardLayout>
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold mb-4">Scenario not found</h1>
            <Link to="/avatar/practice">
              <Button color="primary">Return to Practice</Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-6">
            <Link
              to="/avatar/practice/avatar-select"
              className="text-gray-500 hover:text-gray-700"
            >
              ← Back
            </Link>
            <h1 className="text-2xl font-bold">Prepare for Session</h1>
          </div>

          <Card className="p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">{scenario.name}</h2>
            <Badge className="mb-4" color="primary">
              {scenario.difficulty || "Beginner"}
            </Badge>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium mb-2">Description</h3>
                <p className="text-gray-600">{scenario.description}</p>
              </div>
              <div>
                <h3 className="font-medium mb-2">Context</h3>
                <p className="text-gray-600">{scenario.context}</p>
              </div>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button color="primary" size="lg" onClick={startSession}>
              Start Session
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
