import { Injectable, inject } from "@angular/core";
import { SurveyorStatusEnum } from "../../../shared/models/domain.models";
import { getCaseIconPath } from "../../../shared/constants/case-status.map";
import {
    SURVEYOR_ICON_PATH,
    SurveyorIconKey,
} from "../../../shared/constants/surveyor-status.map";
import { LanguageService } from "../../../core/services/language.service";

interface ClusterTheme {
    accent: string;
    soft: string;
    text: string;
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
            const vehicle = vehicleType === 1 ? "car" : "motor";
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

        const colorClass = count <= 2
            ? "surveyor-case-badge-green"
            : "surveyor-case-badge-red";

        return {
            text: String(count),
            color: "#ffffff",
            fontSize: "9px",
            fontWeight: "bold",
            className: `surveyor-case-badge ${colorClass}`,
        };
    }

    getSurveyorLabelKey(count: number, status: number): string {
        if (status !== SurveyorStatusEnum.Active || (count ?? 0) === 0) {
            return "empty";
        }

        return `${count}-${count <= 2 ? "green" : "red"}`;
    }

    buildCaseClusterIcon(count: number): google.maps.Icon {
        return this.buildClusterIcon(
            count,
            this.ls.instant("nav.cases") || "Cases",
            {
                accent: "#0b5fff",
                soft: "#0b4fd5",
                text: "#eff6ff",
            },
        );
    }

    buildSurveyorClusterIcon(count: number): google.maps.Icon {
        return this.buildClusterIcon(
            count,
            this.ls.instant("nav.surveyors") || "Surveyors",
            {
                accent: "#11a36a",
                soft: "#0b6f49",
                text: "#ecfdf5",
            },
        );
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
        const countText = count > 999 ? "999+" : String(count);
        const label = labelText.trim();
        const cacheKey = `${countText}|${label}|${theme.accent}|${theme.soft}|${theme.text}`;
        let icon = this.clusterIconCache.get(cacheKey);

        if (icon) {
            return icon;
        }

        const escapedLabel = this.escapeSvgText(label);
        const labelLength = [...label].length;
        const size = Math.max(
            64,
            Math.min(82, 62 + countText.length * 4 + Math.max(0, labelLength - 7) * 2),
        );
        const center = size / 2;
        const mainRadius = center - 9;
        const innerRadius = mainRadius - 5;
        const countFontSize = countText.length > 3 ? 16 : countText.length > 2 ? 19 : 23;
        const labelFontSize = labelLength > 12 ? 6.5 : labelLength > 8 ? 7.5 : 8.5;

        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                <circle cx="${center}" cy="${center}" r="${mainRadius + 4}" fill="${theme.accent}" opacity="0.13"/>
                <circle cx="${center}" cy="${center + 2}" r="${mainRadius}" fill="#020617" opacity="0.18"/>
                <circle cx="${center}" cy="${center}" r="${mainRadius}" fill="${theme.soft}" fill-opacity="0.62" stroke="${theme.accent}" stroke-opacity="0.64" stroke-width="1.5"/>
                <circle cx="${center}" cy="${center}" r="${innerRadius}" fill="#020617" opacity="0.10"/>
                <circle cx="${center - 8}" cy="${center - 10}" r="${innerRadius * 0.45}" fill="#ffffff" opacity="0.18"/>
                <text x="${center}" y="${center - 2}" text-anchor="middle" direction="auto" unicode-bidi="plaintext" font-family="Inter, Arial, sans-serif" font-size="${countFontSize}" font-weight="800" fill="${theme.text}" opacity="0.98">${countText}</text>
                <text x="${center}" y="${center + 12}" text-anchor="middle" direction="auto" unicode-bidi="plaintext" font-family="Inter, Arial, sans-serif" font-size="${labelFontSize}" font-weight="750" fill="${theme.text}" opacity="0.86">${escapedLabel}</text>
            </svg>
        `;

        icon = {
            url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
            scaledSize: new google.maps.Size(size, size),
            anchor: new google.maps.Point(center, center),
        };
        this.clusterIconCache.set(cacheKey, icon);
        return icon;
    }

    private escapeSvgText(text: string): string {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    private getSurveyorIconStatusKey(status: number): "active" | "inactive" | "break" {
        switch (status) {
            case SurveyorStatusEnum.Active:
                return "active";
            case SurveyorStatusEnum.OnBreak:
                return "break";
            case SurveyorStatusEnum.Inactive:
            default:
                return "inactive";
        }
    }
}
