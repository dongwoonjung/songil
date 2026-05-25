'use client'

import { useState, useRef } from 'react'

interface ExplainResult {
  current_situation: string
  parent_explanation: string
  next_steps: string[]
  child_summary: string
}

export default function Home() {
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<ExplainResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedImage(file)
    setResult(null)
    setError(null)
    const reader = new FileReader()
    reader.onload = (e) => setImagePreview(e.target?.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    if (!selectedImage) return
    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('image', selectedImage)

      const response = await fetch('/api/explain', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : '다시 시도해주세요')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSpeak = () => {
    if (!result) return
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }
    const text = `${result.current_situation}. ${result.parent_explanation}. ${result.next_steps.join('. ')}`
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ko-KR'
    utterance.rate = 0.85
    utterance.onend = () => setIsSpeaking(false)
    setIsSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const handleShare = async () => {
    if (!result) return
    const shareText = `📱 손길 - 도움 요청\n\n${result.child_summary}\n\n[손길 앱에서 보냄]`
    if (navigator.share) {
      await navigator.share({ title: '손길 - 도움 요청', text: shareText })
    } else {
      await navigator.clipboard.writeText(shareText)
      alert('메시지가 복사됐어요! 카카오톡에 붙여넣기 하세요.')
    }
  }

  return (
    <main className="min-h-screen bg-amber-50">
      {/* Header */}
      <div className="bg-orange-500 text-white px-6 py-8 text-center">
        <h1 className="text-5xl font-bold mb-2">손길 🤝</h1>
        <p className="text-xl">헷갈리는 화면, 쉽게 설명해드려요</p>
      </div>

      <div className="px-4 py-6 max-w-lg mx-auto">
        {/* Upload Section */}
        <div
          className="bg-white rounded-3xl border-4 border-dashed border-orange-300 p-8 text-center cursor-pointer mb-6"
          onClick={() => fileInputRef.current?.click()}
        >
          {imagePreview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imagePreview} alt="선택된 화면" className="max-h-64 mx-auto rounded-xl" />
              <p className="text-gray-500 text-xl mt-3">다른 사진으로 바꾸려면 여기 누르세요</p>
            </div>
          ) : (
            <div>
              <div className="text-7xl mb-4">📷</div>
              <p className="text-2xl font-bold text-gray-700 mb-2">화면 사진 올리기</p>
              <p className="text-xl text-gray-500">헷갈리는 화면을 캡처한 사진을 올려주세요</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageSelect}
          />
        </div>

        {/* Submit Button */}
        {selectedImage && !isLoading && !result && (
          <button
            onClick={handleSubmit}
            className="w-full h-20 bg-orange-500 hover:bg-orange-600 text-white text-2xl font-bold rounded-2xl mb-6 shadow-lg"
          >
            설명해줘요 →
          </button>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="bg-white rounded-3xl p-10 text-center mb-6">
            <div className="text-6xl mb-4 animate-bounce">🔍</div>
            <p className="text-2xl font-bold text-gray-700">잠깐만요...</p>
            <p className="text-xl text-gray-500 mt-2">화면을 분석하고 있어요</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-3xl p-6 mb-6 text-center">
            <p className="text-2xl text-red-600">😥 {error}</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4">
            {/* Current Situation */}
            <div className="bg-yellow-100 border-2 border-yellow-300 rounded-3xl p-6">
              <p className="text-lg text-yellow-700 font-bold mb-1">지금 화면은</p>
              <p className="text-2xl font-bold text-gray-800">{result.current_situation}</p>
            </div>

            {/* Explanation */}
            <div className="bg-white rounded-3xl p-6 shadow">
              <p className="text-lg text-gray-500 font-bold mb-3">📖 설명</p>
              <p className="text-2xl text-gray-800 leading-relaxed">{result.parent_explanation}</p>
            </div>

            {/* Next Steps */}
            {result.next_steps && result.next_steps.length > 0 && (
              <div className="bg-white rounded-3xl p-6 shadow">
                <p className="text-lg text-gray-500 font-bold mb-4">✅ 이렇게 하세요</p>
                <ol className="space-y-3">
                  {result.next_steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="bg-orange-500 text-white text-xl font-bold rounded-full w-10 h-10 flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-2xl text-gray-800 leading-tight">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Action Buttons */}
            <button
              onClick={handleSpeak}
              className={`w-full h-16 text-xl font-bold rounded-2xl shadow ${
                isSpeaking
                  ? 'bg-gray-200 text-gray-700'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
            >
              {isSpeaking ? '⏹ 읽기 중지' : '🔊 소리로 읽어주기'}
            </button>

            <button
              onClick={handleShare}
              className="w-full h-16 bg-green-500 hover:bg-green-600 text-white text-xl font-bold rounded-2xl shadow"
            >
              📱 자녀에게 도움 요청하기
            </button>

            {/* Try Again */}
            <button
              onClick={() => {
                setResult(null)
                setSelectedImage(null)
                setImagePreview(null)
              }}
              className="w-full h-14 bg-gray-200 text-gray-700 text-xl rounded-2xl"
            >
              다른 화면 설명받기
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
