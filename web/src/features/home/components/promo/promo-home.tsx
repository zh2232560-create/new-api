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
import { Footer } from '@/components/layout/components/footer'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { useStatus } from '@/hooks/use-status'

import { CreativeSuite } from './creative-suite'
import { ModelMatrix } from './model-matrix'
import { PricingShowcase } from './pricing-showcase'
import { PromoCta } from './promo-cta'
import { buildApiBaseUrl, getBaseHost } from './promo-data'
import { PromoHero } from './promo-hero'
import { PromoStats } from './promo-stats'
import { UnifiedInterface } from './unified-interface'

interface PromoHomeProps {
  isAuthenticated: boolean
}

export function PromoHome(props: PromoHomeProps) {
  const { status } = useStatus()
  const pricing = usePricingData({
    errorToast: false,
    internalServerErrorRedirect: false,
  })
  const serverAddress =
    typeof status?.server_address === 'string'
      ? status.server_address
      : undefined
  const docsUrl =
    typeof status?.docs_link === 'string' && status.docs_link
      ? status.docs_link
      : 'https://docs.newapi.pro'
  const siteName =
    typeof status?.system_name === 'string' && status.system_name
      ? status.system_name
      : 'suixuapi'
  const logoSrc =
    typeof status?.logo === 'string' && status.logo ? status.logo : '/logo.png'
  const apiBaseUrl = buildApiBaseUrl(serverAddress)
  const baseHost = getBaseHost(apiBaseUrl)

  return (
    <>
      <PromoHero
        apiBaseUrl={apiBaseUrl}
        isAuthenticated={props.isAuthenticated}
        logoSrc={logoSrc}
        models={pricing.models}
        siteName={siteName}
        vendors={pricing.vendors}
      />
      <PromoStats pricing={pricing} />
      <UnifiedInterface
        apiBaseUrl={apiBaseUrl}
        baseHost={baseHost}
        docsUrl={docsUrl}
        pricing={pricing}
      />
      <ModelMatrix logoSrc={logoSrc} pricing={pricing} siteName={siteName} />
      <PricingShowcase baseHost={baseHost} pricing={pricing} />
      <CreativeSuite pricing={pricing} />
      <PromoCta
        apiBaseUrl={apiBaseUrl}
        isAuthenticated={props.isAuthenticated}
        logoSrc={logoSrc}
        siteName={siteName}
      />
      <Footer className='suixuapi-footer' />
    </>
  )
}
