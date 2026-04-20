export class UIHelper {
    public static getSurveryStatusClasses(status: number): string {
        switch (status) {
            case 1:
                return 'bg-green-100 text-green-700';   // Registered
            case 2:
                return 'bg-blue-100 text-blue-700';    // Assigned
            case 3:
                return 'bg-yellow-100 text-yellow-700';// Arrived
            default:
                return 'bg-gray-50 text-gray-500';     // Unknown / default
        }
    }
    public static getCaseTypeText(status: number): string {
        switch (status) {
            case 1:
                return 'Normal';
            case 2:
                return 'RMS';
            default:
                return 'Unknown';
        }
    }
    public static getSurveryStatusText(status: number): string {
        switch (status) {
            case 1:
                return 'Active';
            case 2:
                return 'Offline';
            case 3:
                return 'OnBreak';
            default:
                return 'Unknown Status';
        }
    }
}