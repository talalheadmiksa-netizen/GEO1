import { Injectable, inject } from '@angular/core';
import { SurveyorStatusEnum } from '../../../shared/models/domain.models';
import { getCaseIconPath } from '../../../shared/constants/case-status.map';
import { SURVEYOR_ICON_PATH, SurveyorIconKey } from '../../../shared/constants/surveyor-status.map';
import { LanguageService } from '../../../core/services/language.service';

interface ClusterTheme {
  core: string;    // fill colour
  ring: string;    // border / accent ring
  text: string;    // label text colour
  shadow: string;  // drop-shadow tint
}

@Injectable()
export class MapIconService {
  private readonly ls = inject(LanguageService);
  private readonly caseIconCache = new Map<string, google.maps.Icon>();
  private readonly surveyorIconUrlCache = new Map<string, string>();
  private readonly clusterIconCache = new Map<string, google.maps.Icon>();

  getCaseIcon(caseType: number, status: number): google.maps.Icon {
    const key = `${caseType}-${status}`;
    let icon = this.caseIconCache.get(key);

    if (!icon) {
      icon = this.buildSvgIcon(getCaseIconPath(caseType, status));
      this.caseIconCache.set(key, icon);
    }

    return icon;
  }

  getSurveyorIconUrl(vehicleType: number, status: number): string {
    const cacheKey = `${vehicleType}-${status}`;
    let url = this.surveyorIconUrlCache.get(cacheKey);

    if (!url) {
      const vehicle = vehicleType === 1 ? 'car' : 'motor';
      const statusKey = this.getSurveyorIconStatusKey(status);
      const iconKey = `${vehicle}_${statusKey}` as SurveyorIconKey;
      url = SURVEYOR_ICON_PATH[iconKey];
      this.surveyorIconUrlCache.set(cacheKey, url);
    }

    return url;
  }

  buildSurveyorCaseLabel(count: number, status: number): google.maps.MarkerLabel | null {
    if (status !== SurveyorStatusEnum.Active || (count ?? 0) === 0) {
      return null;
    }

    const colorClass = count <= 2 ? 'surveyor-case-badge-green' : 'surveyor-case-badge-red';

    return {
      text: String(count),
      color: '#ffffff',
      fontSize: '9px',
      fontWeight: 'bold',
      className: `surveyor-case-badge ${colorClass}`,
    };
  }

  getSurveyorLabelKey(count: number, status: number): string {
    if (status !== SurveyorStatusEnum.Active || (count ?? 0) === 0) {
      return 'empty';
    }

    return `${count}-${count <= 2 ? 'green' : 'red'}`;
  }

  buildCaseClusterIcon(count: number): google.maps.Icon {
    return this.buildClusterIcon(count, this.ls.instant('nav.cases') || 'Cases', {
      core: '#1d4ed8',
      ring: '#3b82f6',
      text: '#ffffff',
      shadow: '#1e3a8a',
    });
  }

  buildSurveyorClusterIcon(count: number): google.maps.Icon {
    return this.buildClusterIcon(count, this.ls.instant('nav.surveyors') || 'Surveyors', {
      core: '#065f46',
      ring: '#10b981',
      text: '#ffffff',
      shadow: '#022c22',
    });
  }

  clearDynamicIconCache(): void {
    this.clusterIconCache.clear();
  }

  private buildSvgIcon(url: string): google.maps.Icon {
    return {
      url,
      scaledSize: new google.maps.Size(32, 32),
    };
  }

  private buildClusterIcon(
    count: number,
    labelText: string,
    theme: ClusterTheme,
  ): google.maps.Icon {
    const countText = count > 999 ? '999+' : String(count);
    const label = labelText.trim();
    const fontFamily = this.ls.isRtl ? 'Almarai, Tahoma, Arial, sans-serif' : 'Inter, Arial, sans-serif';
    const cacheKey = `${countText}|${label}|${theme.core}|${this.ls.isRtl ? 'ar' : 'en'}`;
    let icon = this.clusterIconCache.get(cacheKey);

    if (icon) {
      return icon;
    }

    const escapedLabel = this.escapeSvgText(label);

    // Fixed compact size — no scaling by digit count
    const size = 52;
    const c = size / 2;
    const r = c - 3;          // disc radius — tight, no bleed
    const countFs = countText.length > 3 ? 11 : countText.length > 2 ? 12 : 14;
    const labelFs = 7;

    // Stack count above centre, label below
    const countY = c - 5;
    const labelY = c + 7;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <filter id="sh" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="${theme.shadow}" flood-opacity="0.50"/>
    </filter>
    <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%"   stop-color="${theme.ring}" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="${theme.core}" stop-opacity="0.85"/>
    </linearGradient>
  </defs>

  <!-- Thin outer accent ring -->
  <circle cx="${c}" cy="${c}" r="${r + 2}"
          fill="none"
          stroke="${theme.ring}" stroke-opacity="0.30" stroke-width="1.5"/>

  <!-- Main disc -->
  <circle cx="${c}" cy="${c}" r="${r}"
          fill="url(#bg)"
          stroke="${theme.ring}" stroke-opacity="0.65" stroke-width="1.5"
          filter="url(#sh)"/>

  <!-- Subtle top gloss -->
  <ellipse cx="${c}" cy="${c - r * 0.3}" rx="${r * 0.65}" ry="${r * 0.28}"
           fill="#ffffff" fill-opacity="0.10"/>

  <!-- Count -->
  <text x="${c}" y="${countY}"
        text-anchor="middle" dominant-baseline="middle"
        font-family="${fontFamily}"
        font-size="${countFs}" font-weight="700"
        fill="${theme.text}">${countText}</text>

  <!-- Label -->
  <text x="${c}" y="${labelY}"
        text-anchor="middle" dominant-baseline="middle"
        font-family="${fontFamily}"
        font-size="${labelFs}" font-weight="500" letter-spacing="0.2"
        fill="${theme.text}" opacity="0.80">${escapedLabel}</text>
</svg>`;

    icon = {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
      scaledSize: new google.maps.Size(size, size),
      anchor: new google.maps.Point(c, c),
    };
    this.clusterIconCache.set(cacheKey, icon);
    return icon;
  }

  private escapeSvgText(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private getSurveyorIconStatusKey(status: number): 'active' | 'inactive' | 'break' {
    switch (status) {
      case SurveyorStatusEnum.Active:
        return 'active';
      case SurveyorStatusEnum.OnBreak:
        return 'break';
      case SurveyorStatusEnum.Inactive:
      default:
        return 'inactive';
    }
  }
}
