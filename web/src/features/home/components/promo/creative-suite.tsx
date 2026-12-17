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
import {
  ArrowRight,
  AudioLines,
  Clapperboard,
  Database,
  Image as ImageIcon,
  MessageSquareText,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

import { getCreativeCatalog, type PromoPricingState } from './promo-data'

const CREATIVE_CATEGORIES = [
  {
    id: 'chat',
    number: '01',
    icon: MessageSquareText,
    titleKey: 'homePromo.creative.chatTitle',
    descriptionKey: 'homePromo.creative.chatDesc',
  },
  {
    id: 'image',
    number: '02',
    icon: ImageIcon,
    titleKey: 'homePromo.creative.imageTitle',
    descriptionKey: 'homePromo.creative.imageDesc',
  },
  {
    id: 'video',
    number: '03',
    icon: Clapperboard,
    titleKey: 'homePromo.creative.videoTitle',
    descriptionKey: 'homePromo.creative.videoDesc',
  },
  {
    id: 'audio',
    number: '04',
    icon: AudioLines,
    titleKey: 'homePromo.creative.audioTitle',
    descriptionKey: 'homePromo.creative.audioDesc',
  },
  {
    id: 'embedding',
    number: '05',
    icon: Database,
    titleKey: 'homePromo.creative.embeddingTitle',
    descriptionKey: 'homePromo.creative.embeddingDesc',
  },
] as const

const CREATIVE_SKELETON_KEYS = [
  'creative-model-skeleton-1',
  'creative-model-skeleton-2',
] as const

interface CreativeSuiteProps {
  pricing: PromoPricingState
}

export function CreativeSuite(props: CreativeSuiteProps) {
  const { t } = useTranslation()
  const { pricing } = props
  const catalog = getCreativeCatalog(pricing.models)
  const hasCatalog =
    !pricing.isLoading && !pricing.error && pricing.models.length > 0

  return (
    <section
      className='promo-section promo-creative'
      aria-labelledby='promo-creative-title'
    >
      <div className='promo-shell'>
        <div className='promo-section-heading-center'>
          <span className='promo-eyebrow'>
            <span className='promo-eyebrow-line' aria-hidden='true' />
            {t('homePromo.creative.eyebrow')}
            <span className='promo-eyebrow-line' aria-hidden='true' />
          </span>
          <h2 id='promo-creative-title' className='promo-section-title'>
            <span>{t('homePromo.creative.title')}</span>
            <span className='promo-text-accent'>
              {t('homePromo.creative.titleAccent')}
            </span>
          </h2>
          <p className='promo-section-description'>
            {t('homePromo.creative.desc')}
          </p>
        </div>

        <div className='promo-creative-grid'>
          {CREATIVE_CATEGORIES.map((category) => {
            const CategoryIcon = category.icon
            const items = catalog[category.id]
            let countContent = <span>-</span>
            if (pricing.isLoading) {
              countContent = <Skeleton className='h-5 w-8 rounded-md' />
            } else if (hasCatalog) {
              countContent = <span>{items.length}</span>
            }

            return (
              <article
                key={category.id}
                className={`promo-creative-card promo-creative-${category.id}`}
              >
                <div className='promo-creative-card-top'>
                  <span className='promo-creative-icon'>
                    <CategoryIcon className='size-4' aria-hidden='true' />
                  </span>
                  <span className='promo-creative-number'>
                    {category.number}
                  </span>
                </div>

                <h3>{t(category.titleKey)}</h3>
                <p>{t(category.descriptionKey)}</p>

                <div
                  className={`promo-creative-art promo-creative-art-${category.id}`}
                  aria-hidden='true'
                >
                  <span className='promo-creative-art-primary' />
                  <span className='promo-creative-art-secondary' />
                </div>

                <div className='promo-creative-models'>
                  <div className='promo-creative-models-head'>
                    <span>{t('homePromo.creative.modelsLabel')}</span>
                    <span>{countContent}</span>
                  </div>
                  <div className='promo-creative-models-list'>
                    {pricing.isLoading &&
                      CREATIVE_SKELETON_KEYS.map((key) => (
                        <Skeleton
                          key={key}
                          className='h-5 w-full rounded-md'
                        />
                      ))}
                    {!pricing.isLoading &&
                      items.slice(0, 2).map((model) => (
                        <span
                          key={`${model.id}:${model.model_name}`}
                          title={model.model_name}
                        >
                          {model.model_name}
                        </span>
                      ))}
                    {!pricing.isLoading && items.length === 0 && (
                      <span className='promo-creative-empty'>
                        {t('homePromo.creative.noModels')}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className='promo-creative-flow'>
          <span>{t('homePromo.creative.stepIdea')}</span>
          <ArrowRight className='size-3.5' aria-hidden='true' />
          <span>{t('homePromo.creative.stepChat')}</span>
          <ArrowRight className='size-3.5' aria-hidden='true' />
          <span>{t('homePromo.creative.stepGenerate')}</span>
          <ArrowRight className='size-3.5' aria-hidden='true' />
          <span>{t('homePromo.creative.stepPublish')}</span>
        </div>
      </div>
    </section>
  )
}
