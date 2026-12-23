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
import type { PricingModel } from '../types'

export const PRICING_DISPLAY_GROUP_IDS = [
  'free',
  'special-price',
  'gpt-special-price',
  'discount-plus',
  'discount-pro',
  'discount-max',
  'discount-ultra',
  'image',
  'video',
] as const

export type PricingDisplayGroupId = (typeof PRICING_DISPLAY_GROUP_IDS)[number]

type PricingDisplayGroupDefinition = {
  id: PricingDisplayGroupId
  ratio: number
}

// These ratios are display labels only. They are never used for billing.
export const PRICING_DISPLAY_GROUPS: readonly PricingDisplayGroupDefinition[] =
  [
    { id: 'free', ratio: 0 },
    { id: 'special-price', ratio: 0.025 },
    { id: 'gpt-special-price', ratio: 0.05 },
    { id: 'discount-plus', ratio: 0.1 },
    { id: 'discount-pro', ratio: 0.2 },
    { id: 'discount-max', ratio: 0.4 },
    { id: 'discount-ultra', ratio: 0.5 },
    { id: 'image', ratio: 1 },
    { id: 'video', ratio: 1 },
  ]

const displayGroupMap = new Map(
  PRICING_DISPLAY_GROUPS.map((group) => [group.id, group] as const)
)

const specialPriceModelNames = new Set([
  'glm-5.3',
  'GLM-5.3-Flash',
  'deepseek-v4.1-flash-1214',
  'deepseek-v4.1-flash-1017',
  'Qwen4-35B-A3B',
  'MiMo-V2.6-Flash',
  'Hy4-flash',
])

export function formatPricingDisplayGroupRatio(
  ratio: number | undefined
): string | undefined {
  if (ratio == null) return undefined
  return `x${Number.isInteger(ratio) ? ratio : ratio.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}`
}

export function getPricingDisplayGroupRatio(group: string): number | undefined {
  return displayGroupMap.get(group as PricingDisplayGroupId)?.ratio
}

export function getPricingDisplayGroupLabel(group: string): string {
  const ratio = getPricingDisplayGroupRatio(group)
  const ratioLabel = formatPricingDisplayGroupRatio(ratio)
  return ratioLabel ? `${group} ${ratioLabel}` : group
}

export function getModelDisplayGroups(
  model: PricingModel
): PricingDisplayGroupId[] {
  const actualGroups = Array.isArray(model.enable_groups)
    ? model.enable_groups
    : []
  if (actualGroups.length === 0) return []

  const actualGroupSet = new Set(actualGroups)
  const groups = new Set<PricingDisplayGroupId>()

  for (const group of PRICING_DISPLAY_GROUPS) {
    if (actualGroupSet.has(group.id)) {
      groups.add(group.id)
    }
  }

  if (specialPriceModelNames.has(model.model_name.trim())) {
    groups.add('special-price')
  }

  return PRICING_DISPLAY_GROUP_IDS.filter((id) => groups.has(id))
}

export function getModelDisplayGroupLabels(model: PricingModel): string[] {
  return getModelDisplayGroups(model).map(getPricingDisplayGroupLabel)
}
