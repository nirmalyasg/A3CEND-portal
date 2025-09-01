
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronRight, ChevronDown, Play } from "lucide-react"
import { useState } from "react"
import type { SpeechAnalytics } from "./types"

interface WordChoiceTabProps {
  analytics: SpeechAnalytics
}

// export function WordChoiceTab({ analytics }: WordChoiceTabProps) {
//   const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
//     fillerWords: true,
//   })

//   const toggleSection = (section: string) => {
//     setExpandedSections((prev) => ({
//       ...prev,
//       [section]: !prev[section],
//     }))
//   }

//   return (
//     <div className="space-y-6">
//       {/* What went well */}
//       <div>
//         <div className="flex items-center space-x-2 mb-4">
//           <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
//           <h3 className="font-medium">What went well</h3>
//         </div>

//         {/* Sentence Openers */}
//         <Card>
//           <CardHeader>
//             <div className="flex items-center justify-between">
//               <CardTitle className="text-base flex items-center space-x-2">
//                 <ChevronRight className="w-4 h-4" />
//                 <span>Sentence Openers</span>
//               </CardTitle>
//               <span className="text-sm text-primary font-medium">0 recurring</span>
//             </div>
//           </CardHeader>
//         </Card>
//       </div>

//       {/* What could have gone better */}
//       <div>
//         <div className="flex items-center space-x-2 mb-4">
//           <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
//           <h3 className="font-medium">What could have gone better</h3>
//         </div>

//         {/* Filler Words */}
//         <Card className="mb-4">
//           <CardHeader>
//             <div className="flex items-center justify-between">
//               <CardTitle className="text-base flex items-center space-x-2">
//                 <Button variant="ghost" size="sm" onClick={() => toggleSection("fillerWords")} className="p-0 h-auto">
//                   {expandedSections.fillerWords ? (
//                     <ChevronDown className="w-4 h-4" />
//                   ) : (
//                     <ChevronRight className="w-4 h-4" />
//                   )}
//                 </Button>
//                 <span>Filler Words</span>
//               </CardTitle>
//               <span className="text-sm text-primary font-medium">
//                 {analytics.wordChoice.fillerWords.length} filler(s),{" "}
//                 {analytics.wordChoice.fillerWords.reduce((acc, word) => acc + word.percentage, 0)}%
//               </span>
//             </div>
//           </CardHeader>
//           {expandedSections.fillerWords && (
//             <CardContent>
//               <div className="space-y-4">
//                 <p className="text-sm text-center text-muted-foreground">Try getting to 3% by pausing instead.</p>
//                 <div className="text-center">
//                   <Button variant="link" size="sm" className="text-primary">
//                     How to avoid filler words ↗
//                   </Button>
//                 </div>

//                 {/* Filler Words List */}
//                 <div className="flex items-center justify-center space-x-8">
//                   {analytics.wordChoice.fillerWords.map((filler, index) => (
//                     <div key={index} className="flex items-center space-x-2">
//                       <span className="font-medium">{filler.count}</span>
//                       <span className="text-muted-foreground">{filler.word}</span>
//                       {/* <Button
//                         variant="ghost"
//                         size="sm"
//                         className="w-8 h-8 p-0 rounded-full bg-primary text-primary-foreground"
//                       >
//                         <Play className="w-3 h-3" />
//                       </Button> */}
//                     </div>
//                   ))}
//                 </div>
//               </div>
//             </CardContent>
//           )}
//         </Card>

//         {/* Weak Words */}
//         <Card>
//           <CardHeader>
//             <div className="flex items-center justify-between">
//               <CardTitle className="text-base flex items-center space-x-2">
//                 <ChevronRight className="w-4 h-4" />
//                 <span>Weak Words</span>
//               </CardTitle>
//               <span className="text-sm text-primary font-medium">
//                 {analytics.wordChoice.weakWords.length} weak words,{" "}
//                 {analytics.wordChoice.weakWords.reduce((acc, word) => acc + word.percentage, 0)}%
//               </span>
//             </div>
//           </CardHeader>
//         </Card>
//       </div>
//     </div>
//   )
// }

 
 

export function WordChoiceTab({ analytics }: WordChoiceTabProps) {
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    fillerWords: true,
    weakWords: false,
    sentenceOpeners: false,
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const AccordionCard = ({
    id,
    title,
    items,
    showPercentage = false,
    tip,
    children,
  }: {
    id: string
    title: string
    items: any[]
    showPercentage?: boolean
    tip?: string
    children?: React.ReactNode
  }) => {
    const totalPercentage = showPercentage
      ? items.reduce((acc, word) => acc + (word.percentage || 0), 0)
      : null

    return (
      <Card className="mb-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleSection(id)}
                className="p-0 h-auto"
              >
                {expandedSections[id] ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </Button>
              <span>
                {title} ({items.length}
                {showPercentage && ` – ${totalPercentage}%`})
              </span>
            </CardTitle>
          </div>
        </CardHeader>

        {expandedSections[id] && (
          <CardContent>
            {tip && (
              <p className="text-sm text-center text-muted-foreground mb-4">
                {tip}
              </p>
            )}
            {children}
          </CardContent>
        )}
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* What went well */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What went well</h3>
        </div>

        {/* Sentence Openers */}
        <AccordionCard
          id="sentenceOpeners"
          title="Sentence Openers"
          items={analytics.wordChoice.sentenceOpeners}
        >
          <div className="space-y-2">
            {analytics.wordChoice.sentenceOpeners.map((opener, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{opener.opener}</span>
                <span className="font-medium">{opener.count}</span>
              </div>
            ))}
          </div>
        </AccordionCard>
      </div>

      {/* What could have gone better */}
      <div>
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
          <h3 className="font-medium">What could have gone better</h3>
        </div>

        {/* Filler Words */}
        <AccordionCard
          id="fillerWords"
          title="Filler Words"
          items={analytics.wordChoice.fillerWords}
          showPercentage
          tip="Try getting to 3% by pausing instead."
        >
          <div className="text-center mb-4">
            <Button variant="link" size="sm" className="text-primary">
              How to avoid filler words ↗
            </Button>
          </div>
          <div className="flex items-center justify-center space-x-8">
            {analytics.wordChoice.fillerWords.map((filler, index) => (
              <div key={index} className="flex items-center space-x-2">
                <span className="font-medium">{filler.count}</span>
                <span className="text-muted-foreground">{filler.word}</span>
              </div>
            ))}
          </div>
        </AccordionCard>

        {/* Weak Words */}
        <AccordionCard
          id="weakWords"
          title="Weak Words"
          items={analytics.wordChoice.weakWords}
          showPercentage
        >
          <div className="space-y-2">
            {analytics.wordChoice.weakWords.map((weak, index) => (
              <div key={index} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{weak.word}</span>
                <span className="font-medium">{weak.count}</span>
              </div>
            ))}
          </div>
        </AccordionCard>
      </div>
    </div>
  )
}

