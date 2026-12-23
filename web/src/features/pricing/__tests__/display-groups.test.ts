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
import { describe, expect, it } from 'vitest'

import {
  getModelDisplayGroups,
  getModelDisplayGroupLabels,
  getPricingDisplayGroupLabel,
  PRICING_DISPLAY_GROUP_IDS,
} from '../lib/display-groups'
import { filterByGroup } from '../lib/filters'
import { getDisplayGroupRatio } from '../lib/model-helpers'
import type { PricingModel } from '../types'

function pricingModel(overrides: Partial<PricingModel> = {}): PricingModel {
  return {
    id: 1,
    model_name: 'example-model',
    quota_type: 0,
    model_ratio: 1,
    completion_ratio: 1,
    enable_groups: ['default'],
    ...overrides,
  }
}

describe('pricing display groups', () => {
  it('formats every configured display group with its label multiplier', () => {
    expect(
      [
        'free',
        'special-price',
        'gpt-special-price',
        'discount-plus',
        'discount-pro',
        'discount-max',
        'discount-ultra',
        'image',
        'video',
      ].map(getPricingDisplayGroupLabel)
    ).toEqual([
      'free x0',
      'special-price x0.025',
      'gpt-special-price x0.05',
      'discount-plus x0.1',
      'discount-pro x0.2',
      'discount-max x0.4',
      'discount-ultra x0.5',
      'image x1',
      'video x1',
    ])
  })

  it('uses matching real route groups and hides legacy user-level groups', () => {
    expect(
      getModelDisplayGroups(
        pricingModel({
          enable_groups: [
            'vip',
            'discount-pro',
            'special-price',
            'gpt-special-price',
          ],
        })
      )
    ).toEqual(['special-price', 'gpt-special-price', 'discount-pro'])
  })

  it('assigns only the configured models to special-price', () => {
    const modelNames = [
      'glm-5.3',
      'GLM-5.3-Flash',
      'deepseek-v4.1-flash-1214',
      'deepseek-v4.1-flash-1017',
      'Qwen4-35B-A3B',
      'MiMo-V2.6-Flash',
      'Hy4-flash',
    ]
    expect(
      modelNames.map((model_name) =>
        getModelDisplayGroupLabels(pricingModel({ model_name }))
      )
    ).toEqual(modelNames.map(() => ['special-price x0.025']))
  })

  it('does not force removed Claude models into special-price', () => {
    const models = ['claude-opus-5-5', 'claude-sonnet-5-5']
    expect(
      models.map((model_name) =>
        getModelDisplayGroupLabels(
          pricingModel({
            model_name,
            enable_groups: ['discount-ultra'],
          })
        )
      )
    ).toEqual(models.map(() => ['discount-ultra x0.5']))
  })

  it('leaves every other display group empty for unlisted models', () => {
    expect(
      [
        'gpt-6.2-sol',
        'claude-sonnet-5',
        'deepseek-v4.1-flash-free',
        'glm-5.3-flash-free',
        'Qwen3.8-27B',
        'z-ai/glm-5.3-flash',
        'deepseek/deepseek-v4.1-flash-1214',
        'deepseek/deepseek-v4.1-flash-1017',
      ].map((model_name) =>
        getModelDisplayGroups(
          pricingModel({
            model_name,
            model_ratio: model_name.includes('free') ? 0 : 1,
          })
        )
      )
    ).toEqual([[], [], [], [], [], [], [], []])
  })

  it('keeps display multipliers out of price ratio resolution', () => {
    const model = pricingModel({
      model_name: 'glm-5.3',
      enable_groups: ['default', 'vip'],
      group_ratio: { default: 1, vip: 0.8 },
    })
    expect(getModelDisplayGroups(model)).toEqual(['special-price'])
    expect(getDisplayGroupRatio(model, 'special-price')).toBe(0.8)
  })

  it('returns only explicitly assigned models when filtering groups', () => {
    const models = [
      pricingModel({ id: 1, model_name: 'glm-5.3' }),
      pricingModel({ id: 2, model_name: 'gpt-6.2-sol' }),
      pricingModel({
        id: 3,
        model_name: 'deepseek-v4.1-flash-1214',
      }),
    ]

    expect(
      filterByGroup(models, 'special-price').map((model) => model.id)
    ).toEqual([1, 3])
    expect(filterByGroup(models, 'discount-plus')).toEqual([])
  })

  it('keeps every configured display group in the sidebar order', () => {
    expect(PRICING_DISPLAY_GROUP_IDS).toEqual([
      'free',
      'special-price',
      'gpt-special-price',
      'discount-plus',
      'discount-pro',
      'discount-max',
      'discount-ultra',
      'image',
      'video',
    ])
  })
})
