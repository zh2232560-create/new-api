/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import type { PricingModel } from '@/features/pricing/types'
import type { usePricingData } from '@/features/pricing/hooks/use-pricing-data'

export type PromoAccent = 'teal' | 'coral' | 'cyan' | 'amber'

export type FeaturedModel = {
  model: PricingModel
  accent: PromoAccent
}

export type CreativeCategory =
  | 'chat'
  | 'image'
  | 'video'
  | 'audio'
  | 'embedding'

export type CreativeModelMap = Record<CreativeCategory, PricingModel[]>

export type PromoVendor = {
  name: string
  icon?: string
}

export type PromoPricingState = ReturnType<typeof usePricingData>

export const ORBIT_POSITIONS = [
  { x: 50, y: 8 },
  { x: 81, y: 20 },
  { x: 92, y: 50 },
  { x: 81, y: 80 },
  { x: 50, y: 92 },
  { x: 19, y: 80 },
  { x: 8, y: 50 },
  { x: 19, y: 20 },
] as const

export const PROMO_ACCENTS: PromoAccent[] = [
  'teal',
  'coral',
  'cyan',
  'amber',
]

export const FALLBACK_VENDORS = [
  { name: 'OpenAI', icon: 'OpenAI' },
  { name: 'Anthropic', icon: 'Claude.Color' },
  { name: 'DeepSeek', icon: 'DeepSeek.Color' },
  { name: 'Moonshot', icon: 'Moonshot' },
  { name: 'Qwen', icon: 'Qwen.Color' },
  { name: 'Kling', icon: 'Kling.Color' },
  { name: 'Seedance', icon: 'ByteDance.Color' },
  { name: 'MiniMax', icon: 'Minimax.Color' },
] as const

export const COMPATIBLE_APPS = [
  { name: 'Cherry Studio', mark: 'CS', accent: 'teal' },
  { name: 'CC Switch', mark: 'CC', accent: 'coral' },
  { name: 'AionUI', mark: 'AI', accent: 'cyan' },
  { name: 'Lobe Chat', mark: 'LC', accent: 'amber' },
  { name: 'OpenCat', mark: 'OC', accent: 'teal' },
] as const

const FEATURED_PATTERNS: RegExp[] = [
  /claude|gpt|gemini|grok/i,
  /deepseek|qwen|glm|kimi|moonshot|mistral/i,
  /agnes|image|flux|seedream|imagen|dall-?e|midjourney/i,
  /kling|seedance|wan|veo|sora|video/i,
  /tts|cosyvoice|whisper|speech|voice|funaudio/i,
  /embed|bge|rerank|vector/i,
]

const CREATIVE_PATTERNS: Record<CreativeCategory, RegExp> = {
  chat: /claude|gpt|gemini|deepseek|qwen|glm|kimi|moonshot|mimo/i,
  image: /agnes|image|flux|seedream|imagen|dall-?e|midjourney/i,
  video: /kling|seedance|wan|veo|sora|video/i,
  audio: /tts|cosyvoice|whisper|speech|voice|funaudio/i,
  embedding: /embed|bge|rerank|vector/i,
}

const NON_CHAT_PATTERN =
  /image|video|tts|audio|voice|speech|whisper|cosyvoice|funaudio|embed|bge|rerank|vector|kling|seedance/i

function modelKey(model: PricingModel): string {
  return `${model.id}:${model.model_name}`
}

export function buildApiBaseUrl(serverAddress?: string | null): string {
  const configured = serverAddress?.trim()
  const fallbackOrigin =
    typeof window !== 'undefined' ? window.location.origin : ''
  const raw = configured || fallbackOrigin

  if (!raw) return '/v1'

  const normalized = raw.replace(/\/+$/, '').replace(/\/v1$/i, '')
  return normalized ? `${normalized}/v1` : '/v1'
}

export function getBaseHost(baseUrl: string): string {
  return baseUrl
    .replace(/^https?:\/\//i, '')
    .replace(/\/v1\/?$/i, '')
    .replace(/\/+$/, '')
}

export function getFeaturedModels(
  models: PricingModel[],
  limit = 6
): FeaturedModel[] {
  if (!models.length || limit <= 0) return []

  const selectedKeys = new Set<string>()
  const selected: FeaturedModel[] = []

  for (let index = 0; index < FEATURED_PATTERNS.length; index += 1) {
    if (selected.length >= limit) break

    const pattern = FEATURED_PATTERNS[index]
    const match = models.find(
      (model) =>
        !selectedKeys.has(modelKey(model)) && pattern.test(model.model_name)
    )
    if (!match) continue

    selectedKeys.add(modelKey(match))
    selected.push({
      model: match,
      accent: PROMO_ACCENTS[index % PROMO_ACCENTS.length],
    })
  }

  for (const model of models) {
    if (selected.length >= limit) break
    if (selectedKeys.has(modelKey(model))) continue

    selectedKeys.add(modelKey(model))
    selected.push({
      model,
      accent: PROMO_ACCENTS[selected.length % PROMO_ACCENTS.length],
    })
  }

  return selected
}

export function getCreativeCatalog(
  models: PricingModel[]
): CreativeModelMap {
  const result: CreativeModelMap = {
    chat: [],
    image: [],
    video: [],
    audio: [],
    embedding: [],
  }

  const categories = Object.keys(CREATIVE_PATTERNS) as CreativeCategory[]
  for (const category of categories) {
    const pattern = CREATIVE_PATTERNS[category]
    const matches = models.filter((model) => {
      if (!pattern.test(model.model_name)) return false
      if (category === 'chat') {
        return !NON_CHAT_PATTERN.test(model.model_name)
      }
      return true
    })
    result[category] = matches
  }

  if (result.chat.length === 0) {
    result.chat = models
      .filter((model) => !NON_CHAT_PATTERN.test(model.model_name))
  }

  return result
}

export function getCreativeModels(
  models: PricingModel[]
): CreativeModelMap {
  const catalog = getCreativeCatalog(models)
  return {
    chat: catalog.chat.slice(0, 2),
    image: catalog.image.slice(0, 2),
    video: catalog.video.slice(0, 2),
    audio: catalog.audio.slice(0, 2),
    embedding: catalog.embedding.slice(0, 2),
  }
}

export function getPromoVendors(
  vendors: Array<{ name: string; icon?: string }>,
  models: PricingModel[],
  limit = 10
): PromoVendor[] {
  const live: PromoVendor[] = []
  const seen = new Set<string>()

  for (const vendor of vendors) {
    const name = vendor.name?.trim()
    if (!name || seen.has(name)) continue
    seen.add(name)
    live.push({ name, icon: vendor.icon })
  }

  if (live.length === 0) {
    for (const model of models) {
      const name = model.vendor_name?.trim()
      if (!name || seen.has(name)) continue
      seen.add(name)
      live.push({ name, icon: model.vendor_icon })
    }
  }

  if (live.length === 0) {
    return FALLBACK_VENDORS.slice(0, limit).map((vendor) => ({ ...vendor }))
  }

  return live.slice(0, limit)
}
