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
import { ArrowRight, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import type { PricingModel, PricingVendor } from '@/features/pricing/types'
import { getLobeIcon } from '@/lib/lobe-icon'

import { getPromoVendors, ORBIT_POSITIONS } from './promo-data'

interface PromoHeroProps {
  apiBaseUrl: string
  isAuthenticated: boolean
  logoSrc: string
  models: PricingModel[]
  siteName: string
  vendors: PricingVendor[]
}

function getOrbitPosition(index: number) {
  return (
    ORBIT_POSITIONS.at(index % ORBIT_POSITIONS.length) ?? {
      x: 50,
      y: 50,
    }
  )
}

export function PromoHero(props: PromoHeroProps) {
  const { t } = useTranslation()
  const nodes = getPromoVendors(props.vendors, props.models, 8)

  return (
    <section className='promo-hero' aria-labelledby='promo-hero-title'>
      <div className='promo-hero-grid' aria-hidden='true' />
      <div className='promo-hero-particles' aria-hidden='true' />
      <div className='promo-hero-beam promo-hero-beam-left' aria-hidden='true' />
      <div
        className='promo-hero-beam promo-hero-beam-right'
        aria-hidden='true'
      />

      <div className='promo-shell promo-hero-shell'>
        <div className='promo-hero-copy'>
          <div className='promo-badge'>
            <span className='promo-live-dot' aria-hidden='true' />
            <span>{t('homePromo.hero.badge')}</span>
          </div>

          <h1 id='promo-hero-title' className='promo-hero-title'>
            <span>{t('homePromo.hero.titleLine1')}</span>
            <span className='promo-hero-title-accent'>
              {t('homePromo.hero.titleLine2')}
            </span>
          </h1>

          <p className='promo-hero-subtitle'>
            {t('homePromo.hero.subtitle')}
          </p>

          <div className='promo-hero-actions'>
            <Button
              className='promo-btn promo-btn-primary'
              render={
                <Link
                  to={props.isAuthenticated ? '/dashboard' : '/sign-up'}
                />
              }
            >
              <span>
                {props.isAuthenticated
                  ? t('homePromo.hero.primaryAuth')
                  : t('homePromo.hero.primaryGuest')}
              </span>
              <ArrowRight className='size-4' />
            </Button>
            <Button
              variant='outline'
              className='promo-btn promo-btn-secondary'
              render={<Link to='/pricing' />}
            >
              <span>{t('homePromo.hero.secondary')}</span>
            </Button>
          </div>

          <div className='promo-baseurl'>
            <div className='promo-baseurl-meta'>
              <span className='promo-baseurl-label'>
                {t('homePromo.hero.baseUrlLabel')}
              </span>
              <span className='promo-baseurl-state'>
                <span className='promo-live-dot' aria-hidden='true' />
                {t('homePromo.hero.apiReady')}
              </span>
            </div>
            <div className='promo-baseurl-value'>
              <code title={props.apiBaseUrl}>{props.apiBaseUrl}</code>
              <CopyButton
                value={props.apiBaseUrl}
                tooltip={t('Copy to clipboard')}
                variant='ghost'
                size='icon'
                className='promo-copy-button'
              />
            </div>
          </div>

          <div className='promo-hero-points'>
            <span>
              <Check className='size-3.5' aria-hidden='true' />
              {t('homePromo.hero.apiReady')}
            </span>
            <span>
              <Check className='size-3.5' aria-hidden='true' />
              {t('homePromo.hero.transparentBilling')}
            </span>
            <span>
              <Check className='size-3.5' aria-hidden='true' />
              {t('homePromo.hero.liveRouting')}
            </span>
          </div>
        </div>

        <div className='promo-hero-visual' aria-hidden='true'>
          <div className='promo-orbit promo-orbit-hero'>
            <div className='promo-orbit-ring promo-orbit-ring-1' />
            <div className='promo-orbit-ring promo-orbit-ring-2' />
            <div className='promo-orbit-ring promo-orbit-ring-3' />
            <div className='promo-orbit-cross promo-orbit-cross-x' />
            <div className='promo-orbit-cross promo-orbit-cross-y' />
            <svg
              className='promo-orbit-lines'
              viewBox='0 0 100 100'
              preserveAspectRatio='none'
            >
              {nodes.map((vendor, index) => {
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
            {nodes.map((vendor, index) => {
              const position = getOrbitPosition(index)
              return (
                <div
                  key={vendor.name}
                  className='promo-vendor-node'
                  style={{
                    left: `${position.x}%`,
                    top: `${position.y}%`,
                  }}
                >
                  <span className='promo-vendor-node-icon'>
                    {getLobeIcon(vendor.icon || vendor.name, 14)}
                  </span>
                  <span className='promo-vendor-node-name'>{vendor.name}</span>
                </div>
              )
            })}
          </div>
          <div className='promo-hero-wordmark'>
            <span>{props.siteName}</span>
            <span className='promo-hero-wordmark-line' />
            <span>{t('homePromo.hero.gatewayLabel')}</span>
          </div>
        </div>
      </div>

      <div className='promo-hero-scroll' aria-hidden='true'>
        <span>{t('homePromo.hero.scrollHint')}</span>
        <span className='promo-hero-scroll-line' />
      </div>
    </section>
  )
}
