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
import { Link } from '@tanstack/react-router'
import { AlertCircle, ArrowUpRight, Check, LockKeyhole } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ModelPriceCell } from '@/features/pricing/components/model-price-cell'
import { getBillingModeLabelKey } from '@/features/pricing/lib/billing-mode'
import { getLobeIcon } from '@/lib/lobe-icon'

import { getFeaturedModels, type PromoPricingState } from './promo-data'

const PRICING_POINTS = [
  'homePromo.pricing.point1',
  'homePromo.pricing.point2',
  'homePromo.pricing.point3',
] as const

const PRICING_SKELETON_KEYS = [
  'price-skeleton-1',
  'price-skeleton-2',
  'price-skeleton-3',
  'price-skeleton-4',
] as const

interface PricingShowcaseProps {
  baseHost: string
  pricing: PromoPricingState
}

export function PricingShowcase(props: PricingShowcaseProps) {
  const { t } = useTranslation()
  const { pricing } = props
  const featured = getFeaturedModels(pricing.models, 6)
  const groupNames = Object.keys(pricing.usableGroup)
  const endpointCount = Object.keys(pricing.endpointMap).length
  const selectedGroup =
    pricing.autoGroups.at(0) ?? groupNames.at(0) ?? 'default'
  const showFallback =
    !pricing.isLoading && (Boolean(pricing.error) || featured.length === 0)

  let groupMetric = <span>-</span>
  if (pricing.isLoading) {
    groupMetric = <Skeleton className='h-7 w-12 rounded-md' />
  } else if (groupNames.length > 0) {
    groupMetric = <span>{groupNames.length}</span>
  }

  let endpointMetric = <span>-</span>
  if (pricing.isLoading) {
    endpointMetric = <Skeleton className='h-7 w-12 rounded-md' />
  } else if (endpointCount > 0) {
    endpointMetric = <span>{endpointCount}</span>
  }

  return (
    <section
      className='promo-section promo-pricing-section'
      id='pricing'
      aria-labelledby='promo-pricing-title'
    >
      <div className='promo-shell'>
        <div className='promo-pricing-grid'>
          <div className='promo-section-copy promo-pricing-copy'>
            <span className='promo-eyebrow'>
              <span className='promo-eyebrow-line' aria-hidden='true' />
              {t('homePromo.pricing.eyebrow')}
            </span>
            <h2 id='promo-pricing-title' className='promo-section-title'>
              <span>{t('homePromo.pricing.title')}</span>
              <span className='promo-text-coral'>
                {t('homePromo.pricing.titleAccent')}
              </span>
            </h2>
            <p className='promo-section-description'>
              {t('homePromo.pricing.desc')}
            </p>

            <div className='promo-check-list'>
              {PRICING_POINTS.map((key) => (
                <span key={key}>
                  <span className='promo-check-icon' aria-hidden='true'>
                    <Check className='size-3.5' />
                  </span>
                  {t(key)}
                </span>
              ))}
            </div>

            <div className='promo-pricing-metrics'>
              <div>
                <span className='promo-pricing-metric-value'>
                  {groupMetric}
                </span>
                <span>{t('homePromo.pricing.currentGroups')}</span>
              </div>
              <div>
                <span className='promo-pricing-metric-value'>
                  {endpointMetric}
                </span>
                <span>{t('homePromo.pricing.endpointCount')}</span>
              </div>
            </div>

            <div className='promo-section-actions'>
              <Button
                className='promo-btn promo-btn-coral'
                render={<Link to='/pricing' />}
              >
                <span>{t('homePromo.pricing.explore')}</span>
                <ArrowUpRight className='size-4' />
              </Button>
            </div>
          </div>

          <div
            className='promo-pricing-window'
            aria-busy={pricing.isLoading}
          >
            <div className='promo-window-bar promo-pricing-window-bar'>
              <div className='promo-window-dots' aria-hidden='true'>
                <span />
                <span />
                <span />
              </div>
              <div className='promo-pricing-address'>
                <LockKeyhole className='size-3' aria-hidden='true' />
                <span>
                  {props.baseHost}
                  {t('homePromo.pricing.addressPath')}
                </span>
              </div>
              <span className='promo-pricing-live'>
                <span className='promo-live-dot' aria-hidden='true' />
                {t('homePromo.interface.liveLabel')}
              </span>
            </div>

            <div className='promo-pricing-preview'>
              <div className='promo-pricing-toolbar'>
                <div className='promo-pricing-toolbar-copy'>
                  <strong>{t('homePromo.pricing.previewTitle')}</strong>
                  <span>{t('homePromo.pricing.previewSubtitle')}</span>
                </div>
                <div className='promo-group-chips'>
                  {pricing.isLoading &&
                    PRICING_SKELETON_KEYS.slice(0, 3).map((key) => (
                      <Skeleton key={key} className='h-6 w-16 rounded-md' />
                    ))}
                  {!pricing.isLoading &&
                    groupNames.slice(0, 4).map((group) => (
                      <span
                        key={group}
                        className={
                          group === selectedGroup
                            ? 'promo-group-chip promo-group-chip-active'
                            : 'promo-group-chip'
                        }
                      >
                        {group}
                      </span>
                    ))}
                </div>
              </div>

              {pricing.isLoading && (
                <div className='promo-price-list'>
                  {PRICING_SKELETON_KEYS.map((key) => (
                    <div key={key} className='promo-price-skeleton-row'>
                      <Skeleton className='h-10 w-full rounded-md' />
                      <Skeleton className='h-6 w-20 rounded-md' />
                      <Skeleton className='h-10 w-full rounded-md' />
                    </div>
                  ))}
                </div>
              )}

              {!pricing.isLoading && !showFallback && (
                <div className='promo-price-list'>
                  <div className='promo-price-header'>
                    <span>{t('homePromo.pricing.columnModel')}</span>
                    <span>{t('homePromo.pricing.columnBilling')}</span>
                    <span>{t('homePromo.pricing.columnPrice')}</span>
                  </div>
                  {featured.map(({ model }) => (
                    <div
                      key={`${model.id}:${model.model_name}`}
                      className='promo-price-row'
                    >
                      <div className='promo-price-model'>
                        <span className='promo-price-model-icon'>
                          {getLobeIcon(
                            model.vendor_icon ||
                              model.vendor_name ||
                              model.model_name,
                            18
                          )}
                        </span>
                        <div>
                          <strong title={model.model_name}>
                            {model.model_name}
                          </strong>
                          {model.vendor_name && (
                            <span>{model.vendor_name}</span>
                          )}
                        </div>
                      </div>
                      <div className='promo-price-mode'>
                        <span>{t(getBillingModeLabelKey(model))}</span>
                      </div>
                      <div className='promo-price-value'>
                        <ModelPriceCell
                          model={model}
                          options={{
                            priceRate: pricing.priceRate,
                            usdExchangeRate: pricing.usdExchangeRate,
                            tokenUnit: 'M',
                            selectedGroup,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {showFallback && (
                <div className='promo-pricing-fallback'>
                  <span className='promo-pricing-fallback-icon'>
                    <AlertCircle className='size-5' aria-hidden='true' />
                  </span>
                  <p>{t('homePromo.pricing.fallback')}</p>
                  <Button
                    variant='outline'
                    className='promo-btn promo-btn-light-outline'
                    render={<Link to='/pricing' />}
                  >
                    <span>{t('homePromo.pricing.openCatalog')}</span>
                    <ArrowUpRight className='size-4' />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
