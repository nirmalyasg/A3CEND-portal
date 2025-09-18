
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
     fillerWords: window.location.href.includes("micro-assessment"),
     sentenceOpeners: window.location.href.includes("micro-assessment"),
     weakWords: window.location.href.includes("micro-assessment"),
   })

   const toggleSection = (section: string) => {
     setExpandedSections((prev) => ({
       ...prev,
       [section]: !prev[section],
     }))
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
         <Card className="mb-4">
           <CardHeader>
             <div className="flex items-center justify-between">
               <CardTitle className="text-base flex items-center space-x-2">
                 <Button
                   variant="ghost"
                   size="sm"
                   onClick={() =>{
                      if(!analytics.wordChoice.sentenceOpeners.length)return

                     toggleSection("sentenceOpeners")}}
                   className="p-0 h-auto"
                 >
                   {expandedSections.sentenceOpeners ? (
                     <ChevronDown className="w-4 h-4" />
                   ) : (
                     <ChevronRight className="w-4 h-4" />
                   )}
                 </Button>
                 <span>Sentence Openers</span>
               </CardTitle>
               <span className="text-sm text-primary font-medium">
                 {analytics.wordChoice.sentenceOpeners.length} opener(s)
               </span>
             </div>
           </CardHeader>
           {expandedSections.sentenceOpeners && (
             <CardContent>
               <div className="flex items-center justify-center space-x-8">
                 {analytics.wordChoice.sentenceOpeners.map((opener, index) => (
                   <div key={index} className="flex items-center space-x-2">
                     <span className="font-medium">{opener.count}</span>
                     <span className="text-muted-foreground">{opener.opener}</span>
                   </div>
                 ))}
               </div>
             </CardContent>
           )}
         </Card>
       </div>

       {/* What could have gone better */}
       <div>
         <div className="flex items-center space-x-2 mb-4">
           <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
           <h3 className="font-medium">What could have gone better</h3>
         </div>

         {/* Filler Words */}
         <Card className="mb-4">
           <CardHeader>
             <div className="flex items-center justify-between">
               <CardTitle className="text-base flex items-center space-x-2">
                 <Button
                   variant="ghost"
                   size="sm"
                   onClick={() => {
                     if(!analytics.wordChoice.fillerWords.length)return
                     toggleSection("fillerWords")}}
                   className="p-0 h-auto"
                 >
                   {expandedSections.fillerWords ? (
                     <ChevronDown className="w-4 h-4" />
                   ) : (
                     <ChevronRight className="w-4 h-4" />
                   )}
                 </Button>
                 <span>Filler Words</span>
               </CardTitle>
               <span className="text-sm text-primary font-medium">
                 {analytics.wordChoice.fillerWords.length} filler(s)
               </span>
             </div>
           </CardHeader>
           {expandedSections.fillerWords && (
             <CardContent>
               <div className="space-y-4">
                 <p className="text-sm text-center text-muted-foreground">
                   Try getting to 3% by pausing instead.
                 </p>
                 <div className="text-center">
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
               </div>
             </CardContent>
           )}
         </Card>

         {/* Weak Words */}
         <Card className="mb-4">
           <CardHeader>
             <div className="flex items-center justify-between">
               <CardTitle className="text-base flex items-center space-x-2">
                 <Button
                   variant="ghost"
                   size="sm"
                   onClick={() =>{
                      if(!analytics.wordChoice.weakWords.length)return

                     toggleSection("weakWords")}}
                   className="p-0 h-auto"
                 >
                   {expandedSections.weakWords ? (
                     <ChevronDown className="w-4 h-4" />
                   ) : (
                     <ChevronRight className="w-4 h-4" />
                   )}
                 </Button>
                 <span>Weak Words</span>
               </CardTitle>
               <span className="text-sm text-primary font-medium">
                 {analytics.wordChoice.weakWords.length} weak word(s)
               </span>
             </div>
           </CardHeader>
           {expandedSections.weakWords && (
             <CardContent>
               <div className="flex items-center justify-center space-x-8">
                 {analytics.wordChoice.weakWords.map((weak, index) => (
                   <div key={index} className="flex items-center space-x-2">
                     <span className="font-medium">{weak.count}</span>
                     <span className="text-muted-foreground">{weak.word}</span>
                   </div>
                 ))}
               </div>
             </CardContent>
           )}
         </Card>
       </div>
     </div>
   )
 }
