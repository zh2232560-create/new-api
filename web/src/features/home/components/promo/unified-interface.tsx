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
import { ArrowUpRight, BookOpen, ShieldCheck, Waypoints, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'

import {
  COMPATIBLE_APPS,
  getFeaturedModels,
  type PromoPricingState,
} from './promo-data'

const INTERFACE_POINTS = [
  {
    id: 'migration',
    icon: Zap,
    titleKey: 'homePromo.interface.point1Title',
    descriptionKey: 'homePromo.interface.point1Desc',
  },
  {
    id: 'protocol',
    icon: ShieldCheck,
    titleKey: 'homePromo.interface.point2Title',
    descriptionKey: 'homePromo.interface.point2Desc',
  },
  {
    id: 'billing',
    icon: Waypoints,
    titleKey: 'homePromo.interface.point3Title',
    descriptionKey: 'homePromo.interface.point3Desc',
  },
] as const

interface UnifiedInterfaceProps {
  apiBaseUrl: string
  baseHost: string
  docsUrl: string
  pricing: PromoPricingState
}

export function UnifiedInterface(props: UnifiedInterfaceProps) {
  const { t } = useTranslation()
  const featured = getFeaturedModels(props.pricing.models, 1)
  const sampleModel = featured.at(0)?.model.model_name ?? 'claude-opus-5'
  const endpointUrl = `${props.apiBaseUrl}/chat/completions`

  let docsButton = (
    <Button
      variant='outline'
      className='promo-btn promo-btn-secondary'
      render={<Link to={props.docsUrl} />}
    >
      <BookOpen className='size-4' />
      <span>{t('Docs')}</span>
    </Button>
  )
  if (props.docsUrl.startsWith('http')) {
    docsButton = (
      <Button
        variant='outline'
        className='promo-btn promo-btn-secondary'
        render={
          <a
            href={props.docsUrl}
            target='_blank'
            rel='noopener noreferrer'
          />
        }
      >
        <BookOpen className='size-4' />
        <span>{t('Docs')}</span>
      </Button>
    )
  }

  return (
    <section
      className='promo-section promo-interface'
      id='interface'
      aria-labelledby='promo-interface-title'
    >
      <div className='promo-shell'>
        <div className='promo-interface-grid'>
          <div className='promo-section-copy promo-interface-copy'>
            <span className='promo-eyebrow'>
              <span className='promo-eyebrow-line' aria-hidden='true' />
              {t('homePromo.interface.eyebrow')}
            </span>
            <h2 id='promo-interface-title' className='promo-section-title'>
              <span>{t('homePromo.interface.title')}</span>
              <span className='promo-text-accent'>
                {t('homePromo.interface.titleAccent')}
              </span>
            </h2>
            <p className='promo-section-description'>
              {t('homePromo.interface.desc')}
            </p>

            <div className='promo-interface-points'>
              {INTERFACE_POINTS.map((point) => {
                const PointIcon = point.icon
                return (
                  <div key={point.id} className='promo-interface-point'>
                    <span className='promo-interface-point-icon'>
                      <PointIcon className='size-4' aria-hidden='true' />
                    </span>
                    <div>
                      <p>{t(point.titleKey)}</p>
                      <span>{t(point.descriptionKey)}</span>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className='promo-section-actions'>{docsButton}</div>
          </div>

          <div className='promo-window promo-api-window'>
            <div className='promo-window-bar'>
              <div className='promo-window-dots' aria-hidden='true'>
                <span />
                <span />
                <span />
              </div>
              <div className='promo-window-address'>
                <span className='promo-live-dot' aria-hidden='true' />
                <span>{props.baseHost}</span>
              </div>
              <span className='promo-window-tag'>
                {t('homePromo.interface.liveLabel')}
              </span>
            </div>

            <div className='promo-api-toolbar'>
              <span className='promo-method-badge'>POST</span>
              <code title={endpointUrl}>/v1/chat/completions</code>
              <CopyButton
                value={endpointUrl}
                tooltip={t('Copy to clipboard')}
                variant='ghost'
                size='icon'
                className='promo-window-copy'
              />
            </div>

            <div
              className='promo-code-block'
              role='region'
              aria-label={t('homePromo.interface.requestLabel')}
            >
              <div className='promo-code-line'>
                <span className='promo-code-key'>Authorization:</span>{' '}
                <span className='promo-code-string'>
                  Bearer sk-************3f9a
                </span>
              </div>
              <div className='promo-code-line'>
                <span className='promo-code-key'>Content-Type:</span>{' '}
                <span className='promo-code-string'>application/json</span>
              </div>
              <div className='promo-code-line'>&nbsp;</div>
              <div className='promo-code-line'>
                <span className='promo-code-punctuation'>{'{'}</span>
              </div>
              <div className='promo-code-line promo-code-indent'>
                <span className='promo-code-key'>&quot;model&quot;</span>:{' '}
                <span className='promo-code-string'>
                  &quot;{sampleModel}&quot;
                </span>
                ,
              </div>
              <div className='promo-code-line promo-code-indent'>
                <span className='promo-code-key'>&quot;stream&quot;</span>:{' '}
                <span className='promo-code-boolean'>true</span>,
              </div>
              <div className='promo-code-line promo-code-indent'>
                <span className='promo-code-key'>&quot;messages&quot;</span>:
                [
              </div>
              <div className='promo-code-line promo-code-indent-2'>
                <span className='promo-code-punctuation'>{'{'}</span>
              </div>
              <div className='promo-code-line promo-code-indent-3'>
                <span className='promo-code-key'>&quot;role&quot;</span>:{' '}
                <span className='promo-code-string'>&quot;user&quot;</span>,
              </div>
              <div className='promo-code-line promo-code-indent-3'>
                <span className='promo-code-key'>&quot;content&quot;</span>:{' '}
                <span className='promo-code-string'>
                  &quot;Build something remarkable.&quot;
                </span>
              </div>
              <div className='promo-code-line promo-code-indent-2'>
                <span className='promo-code-punctuation'>{'}'}</span>
              </div>
              <div className='promo-code-line promo-code-indent'>]</div>
              <div className='promo-code-line'>
                <span className='promo-code-punctuation'>{'}'}</span>
              </div>
            </div>

            <div className='promo-response-strip'>
              <div className='promo-response-status'>
                <span className='promo-response-dot' aria-hidden='true' />
                <span>200 OK</span>
              </div>
              <span className='promo-response-text'>
                {t('homePromo.interface.sampleResponse')}
              </span>
              <ArrowUpRight className='size-4' aria-hidden='true' />
            </div>
          </div>
        </div>

        <div className='promo-compatible'>
          <p>{t('homePromo.interface.compatibleTitle')}</p>
          <div className='promo-compatible-list'>
            {COMPATIBLE_APPS.map((app) => (
              <div key={app.name} className='promo-compatible-app'>
                <span
                  className={`promo-compatible-mark promo-compatible-mark-${app.accent}`}
                >
                  {app.mark}
                </span>
                <span>{app.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
