const AttendanceLegend = ({ absenceTypes }) => (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 px-1">
        {absenceTypes.filter(type => type.value !== 'home_based').map(type => (
            <div key={type.value} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-sm border border-black/10" style={{ backgroundColor: type.color }}></span>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{type.caption}</span>
            </div>
        ))}
    </div>
);

export default AttendanceLegend;
