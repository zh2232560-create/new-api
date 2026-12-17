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
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

import type { PromoPricingState } from './promo-data'

interface PromoStatsProps {
  pricing: PromoPricingState
}

export function PromoStats(props: PromoStatsProps) {
  const { t } = useTranslation()
  const { pricing } = props

  const modelCount =
    pricing.models.length > 0 ? pricing.models.length : null
  const vendorCount =
    pricing.vendors.length > 0 ? pricing.vendors.length : null
  const groupCount =
    Object.keys(pricing.usableGroup).length > 0
      ? Object.keys(pricing.usableGroup).length
      : null
  const endpointCount =
    Object.keys(pricing.endpointMap).length > 0
      ? Object.keys(pricing.endpointMap).length
      : null

  const stats = [
    {
      id: 'models',
      label: t('homePromo.stats.models'),
      value: modelCount,
    },
    {
      id: 'vendors',
      label: t('homePromo.stats.vendors'),
      value: vendorCount,
    },
    {
      id: 'groups',
      label: t('homePromo.stats.groups'),
      value: groupCount,
    },
    {
      id: 'endpoints',
      label: t('homePromo.stats.endpoints'),
      value: endpointCount,
    },
  ]

  return (
    <section
      className='promo-stats-section'
      aria-label={t('homePromo.stats.label')}
    >
      <div className='promo-shell'>
        <div className='promo-stats-grid'>
          {stats.map((stat) => (
            <div key={stat.id} className='promo-stat'>
              <div className='promo-stat-value'>
                {pricing.isLoading ? (
                  <Skeleton className='h-8 w-16 rounded-md' />
                ) : (
                  <span>{stat.value ?? '-'}</span>
                )}
              </div>
              <span className='promo-stat-label'>{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
