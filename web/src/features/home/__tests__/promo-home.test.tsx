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
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { toast } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PricingData } from '@/features/pricing/types'
import { createAppQueryClient } from '@/lib/query-client'

import { PromoHome } from '../components/promo'
import type { PromoPricingState } from '../components/promo/promo-data'

type PromoPricingModel = PromoPricingState['models'][number]

const pricingApiMock = vi.hoisted(() => ({
  getPricing: vi.fn(),
}))

vi.mock('@/features/pricing/api', () => ({
  getPricing: pricingApiMock.getPricing,
}))

vi.mock('@tanstack/react-router', () => ({
  Link: (
    props: ComponentProps<'a'> & { to?: string; children?: ReactNode }
  ) => {
    const { to, children, ...rest } = props
    return (
      <a href={to} {...rest}>
        {children}
      </a>
    )
  },
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
  }),
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({
    status: {
      server_address: 'https://ai.hfsxzn.asia',
      docs_link: 'https://docs.hfsxzn.asia',
      system_name: 'suixuapi',
      logo: '/logo.png',
    },
    loading: false,
    error: null,
  }),
}))

vi.mock('@/hooks/use-system-config', () => ({
  useSystemConfig: () => ({
    systemName: 'suixuapi',
    logo: '/logo.png',
    footerHtml: '',
    demoSiteEnabled: false,
    loading: false,
    logoLoaded: true,
  }),
}))

vi.mock('@/lib/lobe-icon', () => ({
  getLobeIcon: (name: string) => <span data-testid={`icon-${name}`} />,
}))

vi.mock('@/components/copy-button', () => ({
  CopyButton: (props: { value: string; tooltip?: string }) => (
    <button type='button' aria-label={props.tooltip} data-value={props.value} />
  ),
}))

function makeModel(
  id: number,
  modelName: string,
  vendorName: string,
  overrides: Partial<PromoPricingModel> = {}
): PromoPricingModel {
  return {
    id,
    model_name: modelName,
    key: modelName,
    vendor_id: id,
    vendor_name: vendorName,
    vendor_icon: vendorName,
    vendor_description: `${vendorName} models`,
    quota_type: 0,
    model_ratio: 5,
    completion_ratio: 2,
    enable_groups: ['default', 'vip'],
    supported_endpoint_types: ['chat'],
    group_ratio: {},
    ...overrides,
  }
}

const MODELS: PromoPricingModel[] = [
  makeModel(1, 'claude-opus-4', 'Anthropic'),
  makeModel(2, 'deepseek-v3', 'DeepSeek'),
  makeModel(3, 'seedream-4', 'ByteDance'),
  makeModel(4, 'kling-v2', 'Kling'),
  makeModel(5, 'whisper-1', 'OpenAI'),
  makeModel(6, 'bge-m3', 'BAAI'),
  makeModel(7, 'gpt-4.1', 'OpenAI'),
  makeModel(8, 'qwen3-235b', 'Qwen'),
  makeModel(9, 'flux-1.1-pro', 'Black Forest Labs'),
  makeModel(10, 'veo-3', 'Google'),
]

function makePricingResponse(): PricingData {
  return {
    success: true,
    data: MODELS.map(
      ({
        id,
        model_name,
        vendor_id,
        quota_type,
        model_ratio,
        completion_ratio,
        enable_groups,
        supported_endpoint_types,
      }) => ({
        id,
        model_name,
        vendor_id,
        quota_type,
        model_ratio,
        completion_ratio,
        enable_groups,
        supported_endpoint_types,
      })
    ),
    vendors: [
      { id: 1, name: 'Anthropic', icon: 'Anthropic' },
      { id: 2, name: 'DeepSeek', icon: 'DeepSeek' },
      { id: 3, name: 'OpenAI', icon: 'OpenAI' },
    ],
    group_ratio: { default: 1, vip: 2 },
    usable_group: {
      default: { desc: 'Default', ratio: 1 },
      vip: { desc: 'VIP', ratio: 2 },
    },
    supported_endpoint: {
      '/v1/chat/completions': 'Chat',
      '/v1/images/generations': 'Images',
      '/v1/embeddings': 'Embeddings',
    },
    auto_groups: ['default'],
  }
}

const clients: QueryClient[] = []

function renderPromo(isAuthenticated = false, client = createAppQueryClient()) {
  clients.push(client)
  return render(
    <QueryClientProvider client={client}>
      <PromoHome isAuthenticated={isAuthenticated} />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  pricingApiMock.getPricing.mockReset()
  pricingApiMock.getPricing.mockResolvedValue(makePricingResponse())
})

afterEach(() => {
  for (const client of clients.splice(0)) client.clear()
  vi.restoreAllMocks()
})

describe('PromoHome', () => {
  it('renders live catalog metrics, real model prices, API base URL and docs', async () => {
    renderPromo()

    const stats = screen.getByRole('region', {
      name: 'homePromo.stats.label',
    })
    await waitFor(() =>
      expect(within(stats).getByText('10')).toBeInTheDocument()
    )
    expect(within(stats).getAllByText('3')).toHaveLength(2)
    expect(within(stats).getAllByText('2')).toHaveLength(1)

    expect(screen.getAllByText('https://ai.hfsxzn.asia/v1')).toHaveLength(1)
    expect(
      document.querySelectorAll('[data-value="https://ai.hfsxzn.asia/v1"]')
    ).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Docs' })).toHaveAttribute(
      'href',
      'https://docs.hfsxzn.asia'
    )

    const matrix = screen.getByRole('region', {
      name: /homePromo\.matrix\.title/,
    })
    expect(within(matrix).getByText('10')).toBeInTheDocument()
    expect(
      within(matrix).getByText('homePromo.matrix.providerCount:3')
    ).toBeInTheDocument()
    expect(within(matrix).getByText('claude-opus-4')).toBeInTheDocument()

    const pricing = screen.getByRole('region', {
      name: /homePromo\.pricing\.title/,
    })
    expect(within(pricing).getByText('claude-opus-4')).toBeInTheDocument()
    expect(within(pricing).getAllByText('10')).toHaveLength(6)
    expect(within(pricing).getAllByText('20')).toHaveLength(6)
    expect(
      within(pricing).queryByText('homePromo.pricing.fallback')
    ).not.toBeInTheDocument()
    expect(
      within(pricing).getByRole('button', {
        name: 'homePromo.pricing.explore',
      })
    ).toHaveAttribute('href', '/pricing')
  })

  it('sends guests to sign-up and authenticated visitors to the dashboard', async () => {
    const guest = renderPromo(false)
    const guestStats = screen.getByRole('region', {
      name: 'homePromo.stats.label',
    })
    await waitFor(() =>
      expect(within(guestStats).getByText('10')).toBeInTheDocument()
    )

    const heroGuestButton = screen.getByRole('button', {
      name: 'homePromo.hero.primaryGuest',
    })
    expect(heroGuestButton).toHaveAttribute('href', '/sign-up')
    const ctaGuestButton = screen.getByRole('button', {
      name: 'homePromo.cta.guestAction',
    })
    expect(ctaGuestButton).toHaveAttribute('href', '/sign-up')
    expect(
      [...document.querySelectorAll('[href]')].some(
        (link) => link.getAttribute('href') === '/dashboard'
      )
    ).toBe(false)

    guest.unmount()
    renderPromo(true)
    const authStats = screen.getByRole('region', {
      name: 'homePromo.stats.label',
    })
    await waitFor(() =>
      expect(within(authStats).getByText('10')).toBeInTheDocument()
    )

    const heroAuthButton = screen.getByRole('button', {
      name: 'homePromo.hero.primaryAuth',
    })
    expect(heroAuthButton).toHaveAttribute('href', '/dashboard')
    const ctaAuthButton = screen.getByRole('button', {
      name: 'homePromo.cta.authAction',
    })
    expect(ctaAuthButton).toHaveAttribute('href', '/dashboard')
    expect(
      [...document.querySelectorAll('[href]')].some(
        (link) => link.getAttribute('href') === '/sign-up'
      )
    ).toBe(false)
  })

  it('keeps the landing page mounted with fallback content when pricing returns 500', async () => {
    const onInternalServerError = vi.fn()
    const notify = vi.spyOn(toast, 'error').mockReturnValue('error')
    pricingApiMock.getPricing.mockRejectedValue(
      Object.assign(new Error('Pricing unavailable'), {
        response: { status: 500 },
      })
    )

    renderPromo(false, createAppQueryClient(onInternalServerError))

    const stats = screen.getByRole('region', {
      name: 'homePromo.stats.label',
    })
    await waitFor(() => expect(within(stats).getAllByText('-')).toHaveLength(4))

    const matrix = screen.getByRole('region', {
      name: /homePromo\.matrix\.title/,
    })
    expect(
      within(matrix).getByText('homePromo.matrix.catalogPending')
    ).toBeInTheDocument()

    const pricing = screen.getByRole('region', {
      name: /homePromo\.pricing\.title/,
    })
    expect(
      within(pricing).getByText('homePromo.pricing.fallback')
    ).toBeInTheDocument()
    expect(
      within(pricing).getByRole('button', {
        name: 'homePromo.pricing.openCatalog',
      })
    ).toHaveAttribute('href', '/pricing')
    expect(onInternalServerError).not.toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()
  })
})
