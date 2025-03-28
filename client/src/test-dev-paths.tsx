import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { json } from 'drizzle-orm/pg-core';

export default function TestDevPaths() {
  const [skillsData, setSkillsData] = useState<any>(null);
  const [learningPathsData, setLearningPathsData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testSkillsEndpoint = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/minimal-development-plans/user-relevant-skills');
      const data = await response.json();
      setSkillsData(data);
      console.log('Skills API Response:', data);
    } catch (error) {
      console.error('Error fetching skills:', error);
    } finally {
      setLoading(false);
    }
  };

  const testLearningPathsEndpoint = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/minimal-development-plans/user-relevant-learning-paths');
      const data = await response.json();
      setLearningPathsData(data);
      console.log('Learning Paths API Response:', data);
    } catch (error) {
      console.error('Error fetching learning paths:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Development Paths API Testing</h1>
      
      <div className="flex gap-4 mb-4">
        <Button onClick={testSkillsEndpoint} disabled={loading}>
          Test Skills API
        </Button>
        <Button onClick={testLearningPathsEndpoint} disabled={loading}>
          Test Learning Paths API
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Skills Response</CardTitle>
          </CardHeader>
          <CardContent>
            {skillsData ? (
              <>
                <div className="mb-2">
                  <strong>Has Assigned Learning Path:</strong> {skillsData.hasAssignedLearningPath ? 'Yes' : 'No'}
                </div>
                <div className="mb-2">
                  <strong>Assigned Learning Path ID:</strong> {skillsData.assignedLearningPathId || 'None'}
                </div>
                <div>
                  <strong>Skills Count:</strong> {skillsData.skills?.length || 0}
                </div>
                <div className="mt-4 max-h-60 overflow-auto">
                  <pre className="text-xs">{JSON.stringify(skillsData, null, 2)}</pre>
                </div>
              </>
            ) : (
              <p>No data yet. Click the button to test the API.</p>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Learning Paths Response</CardTitle>
          </CardHeader>
          <CardContent>
            {learningPathsData ? (
              <>
                <div className="mb-2">
                  <strong>Has Assigned Learning Path:</strong> {learningPathsData.hasAssignedLearningPath ? 'Yes' : 'No'}
                </div>
                <div className="mb-2">
                  <strong>Assigned Learning Path ID:</strong> {learningPathsData.assignedLearningPathId || 'None'}
                </div>
                <div>
                  <strong>Learning Paths Count:</strong> {learningPathsData.learningPaths?.length || 0}
                </div>
                <div className="mt-4 max-h-60 overflow-auto">
                  <pre className="text-xs">{JSON.stringify(learningPathsData, null, 2)}</pre>
                </div>
              </>
            ) : (
              <p>No data yet. Click the button to test the API.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}