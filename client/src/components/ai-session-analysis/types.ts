export interface TranscriptItem {
  itemId: string
  type: "MESSAGE"
  role: "user" | "assistant"
  title: string
  expanded: boolean
  timestamp: string
  createdAtMs: number
  status: "IN_PROGRESS" | "DONE"
  isHidden: boolean
}

export interface SpeechAnalytics {
  sessionId: string
  overallScore: number
  totalDuration: number

  // Talk Time Analysis
  talkTime: {
    userTime: number
    otherTime: number
    userPercentage: number
  }

  // Word Choice Analysis
  wordChoice: {
    fillerWords: {
      word: string
      count: number
      percentage: number
      timestamps: number[]
    }[]
    weakWords: {
      word: string
      count: number
      percentage: number
      timestamps: number[]
    }[]
    sentenceOpeners: {
      opener: string
      count: number
    }[]
  }

  // Listening Analysis
  listening: {
    activeListening: boolean
    engagementLevel: number
    questionsAsked: number
    acknowledgments: number
    interruptions: number
  }

  // Delivery Analysis
  delivery: {
    averagePacing: number // words per minute
    pacingVariation: {
      timestamp: number
      wpm: number
    }[]
    tone: "formal" | "conversational" | "enthusiastic" | "monotonous"
    pauseCount: number
    averagePauseLength: number
  }

  // Feedback
  feedback: {
    strengths: string[]
    growthAreas: string[]
    followUpQuestions: string[]
    summary: string
    pronunciation: {
      issues: string[]
      suggestions: string[]
    }
  }
}

export interface SessionData {
  id: string
  transcript: TranscriptItem[]
  analytics: SpeechAnalytics
  audioUrl?: string
  createdAt: Date
  updatedAt: Date
}
