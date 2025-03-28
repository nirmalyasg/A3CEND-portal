import { useState } from 'react';
import { UserProfileAssessmentInsights } from '@/components/assessment-insights/UserProfileAssessmentInsights';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserCircle, Search } from 'lucide-react';

/**
 * A test page for viewing assessment insights for a user profile
 * This page allows testing the UserProfileAssessmentInsights component with different user IDs
 */
export default function UserAssessmentTest() {
  const [userId, setUserId] = useState<number>(21); // Default to user ID 21
  const [inputUserId, setInputUserId] = useState<string>("21");
  
  const handleUserIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputUserId(e.target.value);
  };
  
  const handleSearch = () => {
    const parsedId = parseInt(inputUserId);
    if (!isNaN(parsedId) && parsedId > 0) {
      setUserId(parsedId);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };
  
  return (
    <div className="container mx-auto py-8">
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-6 w-6 text-primary" />
            User Assessment Insights Test
          </CardTitle>
          <CardDescription>
            Test the assessment insights component with different user IDs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Input
              placeholder="Enter user ID"
              value={inputUserId}
              onChange={handleUserIdChange}
              onKeyDown={handleKeyDown}
              className="max-w-xs"
            />
            <Button onClick={handleSearch} className="gap-1">
              <Search className="h-4 w-4" />
              View
            </Button>
          </div>
          
          <div className="text-sm text-gray-500 mb-6">
            Currently viewing assessment insights for User ID: <strong>{userId}</strong>
          </div>
        </CardContent>
      </Card>
      
      {/* The actual assessment insights component */}
      <UserProfileAssessmentInsights userId={userId} />
    </div>
  );
}