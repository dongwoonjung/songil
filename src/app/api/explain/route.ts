import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'

const client = new Anthropic()

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const imageFile = formData.get('image') as File

    if (!imageFile) {
      return NextResponse.json({ error: '이미지가 없어요' }, { status: 400 })
    }

    const bytes = await imageFile.arrayBuffer()
    const base64 = Buffer.from(bytes).toString('base64')
    const mediaType = imageFile.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType,
                data: base64,
              },
            },
            {
              type: 'text',
              text: `이 화면을 보고 있는 분은 60-70대 어르신입니다.
이 화면이 무엇인지, 지금 어떤 상황인지 아주 쉬운 말로 설명해주세요.
어려운 단어는 절대 쓰지 마세요. 짧고 굵게 설명해주세요.

반드시 아래 JSON 형식으로만 응답해주세요 (다른 말 없이):
{
  "current_situation": "지금 어떤 화면인지 한 줄로 (예: 쿠팡 앱 주문 완료 화면이에요)",
  "parent_explanation": "이 화면에 대한 쉬운 설명 (2-3문장, 어려운 단어 금지)",
  "next_steps": ["할 일 1", "할 일 2", "할 일 3"],
  "child_summary": "자녀분께 보내는 메시지: 부모님이 어떤 상황인지, 어떤 도움이 필요한지 설명"
}`
            }
          ],
        }
      ],
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      throw new Error('텍스트 응답이 없어요')
    }

    // Parse JSON from response
    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('응답 형식이 올바르지 않아요')
    }

    const result = JSON.parse(jsonMatch[0])
    return NextResponse.json(result)

  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: '죄송해요, 다시 시도해주세요' },
      { status: 500 }
    )
  }
}
