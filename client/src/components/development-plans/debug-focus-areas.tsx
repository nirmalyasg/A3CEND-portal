import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Type definitions
export interface FocusAreasResponse {
  success: boolean;
  focusAreas: string[];
  plan_id: number;
  plan_title: string;
  startDate?: string | null;
  endDate?: string | null;
  debug?: {
    raw_focus_areas: any;
    after_parsing: string[];
  };
}

export function DebugFocusAreas() {
  // State for test parameters
  const [planId, setPlanId] = useState<number>(2); // Default to plan ID 2

  // Fetch focus areas for the plan
  const focusAreasQueryKey = [`/api/minimal-development-plans/plan-focus-areas/${planId}`, planId];
  const { data: focusAreasResponse, isLoading, isError, error, refetch } = useQuery<FocusAreasResponse>({
    queryKey: focusAreasQueryKey,
    enabled: !!planId, // Only fetch when planId exists
    retry: 3, // Retry failed requests up to 3 times
    refetchOnWindowFocus: false, // Don't refetch when window regains focus
    gcTime: 0, // Don't keep the cache (React Query v5 uses gcTime instead of cacheTime)
    staleTime: 0, // Always consider data stale
  });

  // For direct API testing without authentication
  const [testResponse, setTestResponse] = useState<any>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [testError, setTestError] = useState<any>(null);
  const [authErrorDetails, setAuthErrorDetails] = useState<any>(null);

  // Function to directly test the API using fetch (no authentication required)
  const testDirectApi = async () => {
    setTestLoading(true);
    try {
      const response = await fetch(`/api/test-focus-areas/plan/${planId}`);
      const data = await response.json();
      console.log('🧪 Direct API test response:', data);
      setTestResponse(data);
      setTestError(null);
    } catch (err) {
      console.error('🧪 Direct API test error:', err);
      setTestError(err);
      setTestResponse(null);
    } finally {
      setTestLoading(false);
    }
  };
  
  // Function to test the authenticated API to get more detailed error info
  const testAuthenticatedApi = async () => {
    setAuthErrorDetails(null);
    try {
      const response = await fetch(`/api/minimal-development-plans/plan-focus-areas/${planId}`);
      const data = await response.json();
      console.log('🔒 Authenticated API test response:', data);
      setAuthErrorDetails({
        success: true,
        status: response.status,
        data
      });
    } catch (err) {
      console.error('🔒 Authenticated API test error:', err);
      setAuthErrorDetails({
        success: false,
        error: err
      });
    }
  };

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-2xl font-bold">Debug Focus Areas</h1>
      
      <div className="flex gap-4 items-center">
        <label className="font-medium">Plan ID:</label>
        <select 
          value={planId} 
          onChange={(e) => setPlanId(parseInt(e.target.value))}
          className="p-2 border rounded"
        >
          <option value={2}>Plan ID 2 (New Manager)</option>
          <option value={3}>Plan ID 3 (Test Plan)</option>
        </select>
        
        <Button onClick={testDirectApi} variant="outline">
          Test Direct API
        </Button>
        
        <Button onClick={testAuthenticatedApi} variant="secondary">
          Test Auth API
        </Button>
        
        <Button onClick={() => refetch()} variant="default">
          Refresh React Query
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* React Query Results */}
        <Card>
          <CardHeader>
            <CardTitle>React Query Results</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p>Loading focus areas...</p>
            ) : isError ? (
              <div className="text-red-500">
                <p>Error fetching focus areas:</p>
                <pre className="bg-gray-100 p-2 rounded mt-2 text-xs">
                  {JSON.stringify(error, null, 2)}
                </pre>
              </div>
            ) : focusAreasResponse ? (
              <div>
                <p><strong>Success:</strong> {focusAreasResponse.success ? 'Yes' : 'No'}</p>
                <p><strong>Plan ID:</strong> {focusAreasResponse.plan_id}</p>
                <p><strong>Plan Title:</strong> {focusAreasResponse.plan_title}</p>
                {focusAreasResponse.startDate && (
                  <p><strong>Start Date:</strong> {new Date(focusAreasResponse.startDate).toLocaleDateString()}</p>
                )}
                {focusAreasResponse.endDate && (
                  <p><strong>End Date:</strong> {new Date(focusAreasResponse.endDate).toLocaleDateString()}</p>
                )}
                <p><strong>Focus Areas ({focusAreasResponse.focusAreas.length}):</strong></p>
                <ul className="list-disc pl-5 mt-2">
                  {focusAreasResponse.focusAreas.map((area: string, index: number) => (
                    <li key={index}>{area}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p>No data available</p>
            )}
          </CardContent>
        </Card>
        
        {/* Direct API Test Results */}
        <Card>
          <CardHeader>
            <CardTitle>Direct API Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            {testLoading ? (
              <p>Testing API...</p>
            ) : testError ? (
              <div className="text-red-500">
                <p>Error testing API:</p>
                <pre className="bg-gray-100 p-2 rounded mt-2 text-xs">
                  {JSON.stringify(testError, null, 2)}
                </pre>
              </div>
            ) : testResponse ? (
              <div>
                <p><strong>Success:</strong> {testResponse.success ? 'Yes' : 'No'}</p>
                {testResponse.plan_id && <p><strong>Plan ID:</strong> {testResponse.plan_id}</p>}
                {testResponse.plan_title && <p><strong>Plan Title:</strong> {testResponse.plan_title}</p>}
                {testResponse.focusAreas && (
                  <>
                    <p><strong>Focus Areas ({testResponse.focusAreas.length}):</strong></p>
                    <ul className="list-disc pl-5 mt-2">
                      {testResponse.focusAreas.map((area: string, index: number) => (
                        <li key={index}>{area}</li>
                      ))}
                    </ul>
                  </>
                )}
                <pre className="bg-gray-100 p-2 rounded mt-4 text-xs overflow-auto max-h-40">
                  {JSON.stringify(testResponse, null, 2)}
                </pre>
              </div>
            ) : (
              <p>Click "Test Direct API" to test</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Authenticated API Test Results */}
      {authErrorDetails && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Authenticated API Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            {authErrorDetails.success ? (
              <div>
                <p><strong>Status:</strong> {authErrorDetails.status}</p>
                <pre className="bg-gray-100 p-2 rounded mt-2 text-xs overflow-auto max-h-60">
                  {JSON.stringify(authErrorDetails.data, null, 2)}
                </pre>
              </div>
            ) : (
              <div className="text-red-500">
                <p>Error testing authenticated API:</p>
                <pre className="bg-gray-100 p-2 rounded mt-2 text-xs">
                  {JSON.stringify(authErrorDetails.error, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default DebugFocusAreas;