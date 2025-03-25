import React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

type Question = {
  id?: number;
  question: string;
  type: string;
  category?: string;
  competency?: string;
  options?: string[];
};

interface LikertScaleQuestionnaireProps {
  questions: Question[];
  showAll?: boolean;
  readonly?: boolean;
  onToggleShowAll?: () => void;
}

const LikertScaleQuestionnaire: React.FC<LikertScaleQuestionnaireProps> = ({
  questions,
  showAll = false,
  readonly = true,
  onToggleShowAll
}) => {
  const displayQuestions = showAll ? questions : questions.slice(0, 5);
  
  return (
    <div className="border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[250px]">Competency</TableHead>
            <TableHead>Question</TableHead>
            <TableHead className="w-[350px] text-center">Response</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayQuestions.map((question, index) => (
            <TableRow key={index}>
              <TableCell className="font-medium align-top py-4">
                {question.category || question.competency || 'Uncategorized'}
              </TableCell>
              <TableCell className="align-top py-4">{question.question}</TableCell>
              <TableCell className="align-top py-4">
                <RadioGroup disabled={readonly} className="flex justify-between">
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="1" id={`q-${index}-1`} />
                    <Label htmlFor={`q-${index}-1`} className="text-xs mt-1">1<br />Strongly<br />Disagree</Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="2" id={`q-${index}-2`} />
                    <Label htmlFor={`q-${index}-2`} className="text-xs mt-1">2<br />Disagree</Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="3" id={`q-${index}-3`} />
                    <Label htmlFor={`q-${index}-3`} className="text-xs mt-1">3<br />Neutral</Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="4" id={`q-${index}-4`} />
                    <Label htmlFor={`q-${index}-4`} className="text-xs mt-1">4<br />Agree</Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="5" id={`q-${index}-5`} />
                    <Label htmlFor={`q-${index}-5`} className="text-xs mt-1">5<br />Strongly<br />Agree</Label>
                  </div>
                </RadioGroup>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      {questions.length > 5 && (
        <div className="py-2 px-4 bg-muted text-center flex justify-center items-center space-x-2">
          <span className="text-sm">
            {showAll 
              ? `Showing all ${questions.length} questions` 
              : `Showing 5 of ${questions.length} questions`}
          </span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onToggleShowAll}
          >
            {showAll ? "Show Less" : "View All"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default LikertScaleQuestionnaire;