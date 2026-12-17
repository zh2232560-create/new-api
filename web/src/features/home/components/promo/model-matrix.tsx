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
import { getLobeIcon } from '@/lib/lobe-icon'

import {
  getPromoVendors,
  ORBIT_POSITIONS,
  PROMO_ACCENTS,
  type PromoPricingState,
} from './promo-data'

const CATEGORY_KEYS = [
  'chat',
  'image',
  'video',
  'audio',
  'embedding',
] as const

const SKELETON_CHIP_KEYS = [
  'model-skeleton-1',
  'model-skeleton-2',
  'model-skeleton-3',
  'model-skeleton-4',
  'model-skeleton-5',
  'model-skeleton-6',
] as const

function getOrbitPosition(index: number) {
  return (
    ORBIT_POSITIONS.at(index % ORBIT_POSITIONS.length) ?? {
      x: 50,
      y: 50,
    }
  )
}

interface ModelMatrixProps {
  logoSrc: string
  pricing: PromoPricingState
  siteName: string
}

export function ModelMatrix(props: ModelMatrixProps) {
  const { t } = useTranslation()
  const { pricing } = props
  const vendors = getPromoVendors(pricing.vendors, pricing.models, 8)
  const modelCount =
    pricing.models.length > 0 ? pricing.models.length : null
  const providerCount =
    pricing.vendors.length > 0 ? pricing.vendors.length : null
  const visibleModels = pricing.models.slice(0, 12)
  const hasCatalog =
    !pricing.isLoading && !pricing.error && pricing.models.length > 0
  let providerSummary = <span>-</span>
  if (pricing.isLoading) {
    providerSummary = <Skeleton className='h-5 w-40 rounded-md' />
  } else if (providerCount !== null) {
    providerSummary = (
      <span>
        {t('homePromo.matrix.providerCount', {
          count: providerCount,
        })}
      </span>
    )
  }

  return (
    <section
      className='promo-section promo-matrix'
      id='models'
      aria-labelledby='promo-matrix-title'
    >
      <div className='promo-shell'>
        <div className='promo-section-heading-center'>
          <span className='promo-eyebrow'>
            <span className='promo-eyebrow-line' aria-hidden='true' />
            {t('homePromo.matrix.eyebrow')}
            <span className='promo-eyebrow-line' aria-hidden='true' />
          </span>
          <h2 id='promo-matrix-title' className='promo-section-title'>
            <span>{t('homePromo.matrix.title')}</span>
            <span className='promo-text-accent'>
              {t('homePromo.matrix.titleAccent')}
            </span>
          </h2>
          <p className='promo-section-description'>
            {t('homePromo.matrix.desc')}
          </p>
        </div>

        <div className='promo-matrix-panel'>
          <div className='promo-matrix-copy'>
            <div className='promo-matrix-count'>
              {pricing.isLoading ? (
                <Skeleton className='h-20 w-36 rounded-lg' />
              ) : (
                <strong>{modelCount ?? '-'}</strong>
              )}
              <span>{t('homePromo.matrix.liveModels')}</span>
            </div>
            <div className='promo-matrix-provider-count'>
              {providerSummary}
            </div>
            <div className='promo-category-chips'>
              {CATEGORY_KEYS.map((category) => (
                <span
                  key={category}
                  className={`promo-category-chip promo-category-chip-${category}`}
                >
                  <span aria-hidden='true' />
                  {t(`homePromo.categories.${category}`)}
                </span>
              ))}
            </div>
          </div>

          <div className='promo-matrix-orbit-wrap' aria-hidden='true'>
            <div className='promo-orbit promo-orbit-matrix'>
              <div className='promo-orbit-ring promo-orbit-ring-1' />
              <div className='promo-orbit-ring promo-orbit-ring-2' />
              <div className='promo-orbit-ring promo-orbit-ring-3' />
              <svg
                className='promo-orbit-lines'
                viewBox='0 0 100 100'
                preserveAspectRatio='none'
              >
                {vendors.map((vendor, index) => {
                  const position = getOrbitPosition(index)
                  return (
                    <line
                      key={vendor.name}
                      x1='50'
                      y1='50'
                      x2={position.x}
                      y2={position.y}
                      vectorEffect='non-scaling-stroke'
                    />
                  )
                })}
              </svg>
              <div className='promo-orbit-core'>
                <span className='promo-orbit-core-ring' />
                <img src={props.logoSrc} alt='' />
              </div>
              {vendors.map((vendor, index) => {
                const position = getOrbitPosition(index)
                return (
                  <div
                    key={vendor.name}
                    className='promo-vendor-node promo-vendor-node-matrix'
                    style={{
                      left: `${position.x}%`,
                      top: `${position.y}%`,
                    }}
                  >
                    <span className='promo-vendor-node-icon'>
                      {getLobeIcon(vendor.icon || vendor.name, 16)}
                    </span>
                    <span className='promo-vendor-node-name'>
                      {vendor.name}
                    </span>
                  </div>
                )
              })}
              <div className='promo-orbit-matrix-label'>
                {props.siteName}
              </div>
            </div>
          </div>
        </div>

        <div className='promo-model-strip'>
          {pricing.isLoading && (
            <div className='promo-model-strip-list'>
              {SKELETON_CHIP_KEYS.map((key) => (
                <Skeleton key={key} className='h-9 w-40 rounded-md' />
              ))}
            </div>
          )}
          {!pricing.isLoading && hasCatalog && (
            <div className='promo-model-strip-list'>
              {visibleModels.map((model, index) => {
                const accent =
                  PROMO_ACCENTS.at(index % PROMO_ACCENTS.length) ?? 'teal'
                return (
                  <div
                    key={`${model.id}:${model.model_name}`}
                    className={`promo-model-chip promo-accent-${accent}`}
                    title={model.model_name}
                  >
                    <span className='promo-model-chip-icon'>
                      {getLobeIcon(
                        model.vendor_icon ||
                          model.vendor_name ||
                          model.model_name,
                        14
                      )}
                    </span>
                    <span>{model.model_name}</span>
                  </div>
                )
              })}
            </div>
          )}
          {!pricing.isLoading && !hasCatalog && (
            <p className='promo-catalog-empty'>
              {t('homePromo.matrix.catalogPending')}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
