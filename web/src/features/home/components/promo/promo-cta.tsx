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
import { ArrowRight, Globe2, LayoutGrid } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { getBaseHost } from './promo-data'

interface PromoCtaProps {
  apiBaseUrl: string
  isAuthenticated: boolean
  logoSrc: string
  siteName: string
}

export function PromoCta(props: PromoCtaProps) {
  const { t } = useTranslation()
  const baseHost = getBaseHost(props.apiBaseUrl)

  return (
    <section
      className='promo-cta'
      aria-labelledby='promo-cta-title'
    >
      <div className='promo-cta-grid' aria-hidden='true' />
      <div className='promo-cta-rings' aria-hidden='true'>
        <span />
        <span />
        <span />
      </div>
      <div className='promo-cta-edge-ring' aria-hidden='true' />

      <div className='promo-shell promo-cta-shell'>
        <span className='promo-cta-eyebrow'>
          <span className='promo-live-dot' aria-hidden='true' />
          {t('homePromo.cta.eyebrow')}
        </span>

        <div className='promo-cta-logo'>
          <img src={props.logoSrc} alt={props.siteName} />
        </div>

        <h2 id='promo-cta-title'>{props.siteName}</h2>
        <p className='promo-cta-tagline'>{t('homePromo.cta.tagline')}</p>
        <p className='promo-cta-description'>{t('homePromo.cta.desc')}</p>

        <div className='promo-cta-actions'>
          <Button
            className='promo-btn promo-btn-coral'
            render={
              <Link
                to={props.isAuthenticated ? '/dashboard' : '/sign-up'}
              />
            }
          >
            <span>
              {props.isAuthenticated
                ? t('homePromo.cta.authAction')
                : t('homePromo.cta.guestAction')}
            </span>
            <ArrowRight className='size-4' />
          </Button>
          <Button
            variant='outline'
            className='promo-btn promo-btn-dark-outline'
            render={<Link to='/pricing' />}
          >
            <LayoutGrid className='size-4' />
            <span>{t('homePromo.cta.viewModels')}</span>
          </Button>
        </div>

        <div className='promo-cta-domain' title={props.apiBaseUrl}>
          <Globe2 className='size-4' aria-hidden='true' />
          <span>{baseHost}</span>
        </div>

        <p className='promo-cta-footnote'>
          {props.siteName}
          <span aria-hidden='true'> / </span>
          {t('homePromo.hero.gatewayLabel')}
        </p>
      </div>
    </section>
  )
}
