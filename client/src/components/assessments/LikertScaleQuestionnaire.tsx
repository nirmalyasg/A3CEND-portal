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
                    <RadioGroupItem value="1" id={`q-${index}-1`} className="h-5 w-5"/>
                    <Label htmlFor={`q-${index}-1`} className="text-xs mt-1 text-center">
                      <div className="font-semibold">1</div>
                      <div>Strongly<br />Disagree</div>
                    </Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="2" id={`q-${index}-2`} className="h-5 w-5"/>
                    <Label htmlFor={`q-${index}-2`} className="text-xs mt-1 text-center">
                      <div className="font-semibold">2</div>
                      <div>Disagree</div>
                    </Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="3" id={`q-${index}-3`} className="h-5 w-5"/>
                    <Label htmlFor={`q-${index}-3`} className="text-xs mt-1 text-center">
                      <div className="font-semibold">3</div>
                      <div>Neutral</div>
                    </Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="4" id={`q-${index}-4`} className="h-5 w-5"/>
                    <Label htmlFor={`q-${index}-4`} className="text-xs mt-1 text-center">
                      <div className="font-semibold">4</div>
                      <div>Agree</div>
                    </Label>
                  </div>
                  <div className="flex flex-col items-center">
                    <RadioGroupItem value="5" id={`q-${index}-5`} className="h-5 w-5"/>
                    <Label htmlFor={`q-${index}-5`} className="text-xs mt-1 text-center">
                      <div className="font-semibold">5</div>
                      <div>Strongly<br />Agree</div>
                    </Label>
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