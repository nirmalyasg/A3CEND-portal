import { useState, useEffect } from 'react';
import { useParams } from 'wouter';
import { 
  Card,
  CardContent, 
  CardHeader, 
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

export default function AssessmentInsightsTest() {
  const [userId, setUserId] = useState<number>(21);
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInsights = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/user-assessment-insights/${userId}/assessment-insights`);
      const jsonData = await response.json();
      
      console.log('API Response:', jsonData);
      
      if (jsonData.success) {
        setData(jsonData.data);
      } else {
        setError(jsonData.error || 'Unknown error occurred');
      }
    } catch (err) {
      console.error('Error fetching insights:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Assessment Insights Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <input
              type="number"
              value={userId}
              onChange={(e) => setUserId(parseInt(e.target.value) || 0)}
              className="border p-2 rounded"
              placeholder="User ID"
            />
            <Button onClick={fetchInsights} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                'Fetch Insights'
              )}
            </Button>
          </div>
          
          {error && (
            <div className="bg-red-100 border border-red-300 text-red-700 p-4 rounded mb-4">
              {error}
            </div>
          )}
          
          {data && (
            <div className="bg-gray-50 p-4 rounded max-h-[600px] overflow-auto">
              <h3 className="font-bold mb-2">Summary</h3>
              <p className="mb-4">{data.summary}</p>
              
              <h3 className="font-bold mb-2">Strengths</h3>
              {data.strengths?.length ? (
                <ul className="list-disc pl-5 mb-4">
                  {data.strengths.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4">No strengths found</p>
              )}
              
              <h3 className="font-bold mb-2">Development Areas</h3>
              {data.developmentAreas?.length ? (
                <ul className="list-disc pl-5 mb-4">
                  {data.developmentAreas.map((a: string, i: number) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4">No development areas found</p>
              )}
              
              <h3 className="font-bold mb-2">Blind Spots</h3>
              {data.blindSpots?.length ? (
                <ul className="list-disc pl-5 mb-4">
                  {data.blindSpots.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4">No blind spots found</p>
              )}
              
              <h3 className="font-bold mb-2">Hidden Strengths</h3>
              {data.hiddenStrengths?.length ? (
                <ul className="list-disc pl-5 mb-4">
                  {data.hiddenStrengths.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4">No hidden strengths found</p>
              )}
              
              <h3 className="font-bold mb-2">Top Gaps</h3>
              {data.topGaps?.length ? (
                <ul className="list-disc pl-5 mb-4">
                  {data.topGaps.map((gap: any, i: number) => (
                    <li key={i}>
                      <strong>{gap.competency}</strong> ({gap.category}): 
                      Self: {gap.selfRating.toFixed(1)}, 
                      Others: {gap.othersRating.toFixed(1)}, 
                      Gap: {gap.gap.toFixed(1)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4">No significant gaps found</p>
              )}
              
              <h3 className="font-bold mb-2">Recommendations</h3>
              {data.recommendations?.length ? (
                <ul className="list-disc pl-5">
                  {data.recommendations.map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p>No recommendations found</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}