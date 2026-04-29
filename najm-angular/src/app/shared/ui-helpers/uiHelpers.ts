export class UIHelper {
  // ── Case Status ──────────────────────────────────────────────────────────

  static getCaseStatusClass(status: number): string {
    const map: Record<number, string> = {
      1: 'bg-blue-50 text-blue-700 border border-blue-200',
      2: 'bg-amber-50 text-amber-700 border border-amber-200',
      3: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      4: 'bg-gray-50 text-gray-600 border border-gray-200',
      5: 'bg-red-50 text-red-700 border border-red-200',
      6: 'bg-purple-50 text-purple-700 border border-purple-200',
    };
    return map[status] ?? 'bg-gray-50 text-gray-500 border border-gray-200';
  }

  static getCaseStatusDotClass(status: number): string {
    const map: Record<number, string> = {
      1: 'bg-blue-500 ring-blue-200',
      2: 'bg-amber-500 ring-amber-200',
      3: 'bg-emerald-500 ring-emerald-200',
      4: 'bg-slate-400 ring-slate-200',
      5: 'bg-red-500 ring-red-200',
      6: 'bg-purple-500 ring-purple-200',
    };
    return map[status] ?? 'bg-slate-400 ring-slate-200';
  }

  static getCaseStatusKey(status: number): string {
    const map: Record<number, string> = {
      1: 'cases.statusRegistered',
      2: 'cases.statusAssigned',
      3: 'cases.statusArrived',
      4: 'cases.statusClosed',
      5: 'cases.statusRejected',
      6: 'cases.statusDuplicate',
    };
    return map[status] ?? 'cases.statusRegistered';
  }

  static getCaseStatusText(status: number): string {
    const map: Record<number, string> = {
      1: 'Registered',
      2: 'Assigned',
      3: 'Arrived',
      4: 'Closed',
      5: 'Rejected',
      6: 'Duplicate',
    };
    return map[status] ?? 'Unknown';
  }

  static getCaseHeaderGradient(status: number): string {
    const map: Record<number, string> = {
      1: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      2: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      3: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      4: 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
      5: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      6: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
    };
    return map[status] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  // ── Case Type ────────────────────────────────────────────────────────────

  static getCaseTypeClass(type: number): string {
    const map: Record<number, string> = {
      1: 'bg-white text-slate-500 border border-slate-300',
      2: 'bg-white text-indigo-500 border border-indigo-300',
    };
    return map[type] ?? 'bg-white text-gray-400 border border-gray-200';
  }

  static getCaseTypeKey(type: number): string {
    const map: Record<number, string> = { 1: 'cases.typeNormal', 2: 'cases.typeRMS' };
    return map[type] ?? 'cases.typeUnknown';
  }

  static getCaseTypeText(type: number): string {
    const map: Record<number, string> = { 1: 'Normal', 2: 'RMS' };
    return map[type] ?? 'Unknown';
  }

  // ── Surveyor Status ──────────────────────────────────────────────────────

  static getSurveyorStatusClass(status: number): string {
    const map: Record<number, string> = {
      1: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      2: 'bg-gray-50 text-gray-600 border border-gray-200',
      3: 'bg-amber-50 text-amber-700 border border-amber-200',
    };
    return map[status] ?? 'bg-gray-50 text-gray-500 border border-gray-200';
  }

  static getSurveyorStatusKey(status: number): string {
    const map: Record<number, string> = {
      1: 'surveyors.statusActive',
      2: 'surveyors.statusOffline',
      3: 'surveyors.statusOnBreak',
    };
    return map[status] ?? 'surveyors.statusOffline';
  }

  static getSurveyorStatusText(status: number): string {
    const map: Record<number, string> = { 1: 'Active', 2: 'Offline', 3: 'On Break' };
    return map[status] ?? 'Unknown';
  }

  static getSurveyorHeaderGradient(status: number): string {
    const map: Record<number, string> = {
      1: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
      2: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
      3: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)',
    };
    return map[status] ?? 'linear-gradient(135deg, #64748b 0%, #475569 100%)';
  }

  // ── Surveyor Vehicle Type ────────────────────────────────────────────────

  static getSurveyorVehicleTypeClass(type: number): string {
    const map: Record<number, string> = {
      1: 'bg-white text-sky-600 border border-sky-200',
      2: 'bg-white text-purple-500 border border-purple-200',
    };
    return map[type] ?? 'bg-white text-gray-400 border border-gray-200';
  }

  static getSurveyorVehicleTypeKey(type: number): string {
    return type === 1 ? 'surveyors.vehicleCar' : 'surveyors.vehicleMotorcycle';
  }

  static getSurveyorVehicleTypeText(type: number): string {
    return type === 1 ? 'Car' : 'Motorcycle';
  }

  static getSurveyorVehicleEmoji(type: number): string {
    return type === 1 ? '🚗' : '🏍';
  }
}
