import { useState, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import PropTypes from 'prop-types';
import { format, isSameDay, getDay, parseISO, differenceInDays, isFirstDayOfMonth } from 'date-fns';
import { uk } from 'date-fns/locale';
import { CALENDAR_DIMENSIONS } from '../../constants/attendanceConfig.js';
import { useNavigate } from 'react-router';
import HoverTooltip from "../HoverTooltip.jsx";
import GroundsCard from "../GroundsCard.jsx";
import { groundsLabel, laneItems, laneSegments, trainingHref } from '../../model/calendarLane.js';

// observer (замість React.memo): zpValue читає оптимістичний стан ЗП з VM.
const CalendarView = observer(({ days, calendarData, isLoading, getTypeColor, onCellClick, onEdit, onDelete, onManageDocuments, dateInterval, workingDays, absenceTypes, zpValue, onToggleZp, canOpenTrainings }) => {
    const navigate = useNavigate();
    const today = new Date();
    const { CELL_WIDTH, EMPLOYEE_NAME_COLUMN_WIDTH } = CALENDAR_DIMENSIONS;
    const [hoveredCell, setHoveredCell] = useState(null);
    const scrollContainerRef = useRef(null);

    // При завантаженні сторінки та зміні діапазону центруємо видиму область
    // на сьогоднішній даті (якщо вона входить у вибраний період)
    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) {
            return;
        }
        const todayIndex = days.findIndex(day => isSameDay(day, new Date()));
        if (todayIndex === -1) {
            return;
        }
        const visibleWidth = container.clientWidth - EMPLOYEE_NAME_COLUMN_WIDTH;
        const target = todayIndex * CELL_WIDTH - visibleWidth / 2;
        container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
        // days перестворюється кожен рендер, тому залежність — dateInterval
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateInterval]);

    const isWorkingDay = (day) => workingDays.includes(getDay(day));

    // Довідкові оверлей-типи (AbsenceType::isOverlay() — "Курси та навчання",
    // "Виїзд за межі гарнізону") разом із курсами реєстру "Навчання"
    // (row.trainings) йдуть другою доріжкою під основним баром: вони можуть
    // збігатися з основною зайнятістю і між собою (model/calendarLane.js).
    const overlayTypeSlugs = new Set(absenceTypes.filter(t => t.is_overlay).map(t => t.value));
    const dayOffset = (date) => EMPLOYEE_NAME_COLUMN_WIDTH + differenceInDays(date, dateInterval.start) * CELL_WIDTH;

    const hexToRgba = (hex, alpha) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    return (
        <div data-i-doc="view:staff-attendance-calendar-view" className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-neutral-700 dark:bg-neutral-800">
            <div ref={scrollContainerRef} className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700">
                <table className="w-full table-fixed border-collapse border-hidden text-left text-xs text-gray-700 dark:text-gray-300">
                    <thead>
                        <tr className="bg-gray-100 dark:bg-neutral-900">
                            <th className="sticky left-0 z-30 border border-gray-200 bg-gray-100 px-1.5 py-2 text-xs font-semibold text-gray-800 dark:border-neutral-700 dark:bg-neutral-900 dark:text-gray-300" style={{ width: `${EMPLOYEE_NAME_COLUMN_WIDTH}px` }}>Співробітник</th>
                            {days.map(day => (
                                <th key={day.toString()} className={`w-9 border border-gray-200 p-1 text-center text-[11px] font-semibold dark:border-neutral-700 ${!isWorkingDay(day) ? 'bg-gray-200 text-gray-600 dark:bg-neutral-700 dark:text-gray-400' : 'text-gray-800 dark:text-gray-300'} ${isSameDay(day, today) ? 'border-r-2 border-r-blue-500 dark:border-r-blue-400' : ''}`}>
                                    {isFirstDayOfMonth(day) ? (
                                        <div className="flex flex-col items-center">
                                            <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400">{format(day, 'MMM', { locale: uk })}</span>
                                            <span>{format(day, 'd')}</span>
                                        </div>
                                    ) : (
                                        format(day, 'd')
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? <tr><td colSpan={days.length + 1} className="px-3 py-8 text-center text-sm text-gray-600 dark:text-gray-400">Завантаження…</td></tr> : calendarData.map((row) => {
                            const segments = laneSegments(laneItems(row, overlayTypeSlugs, getTypeColor), dateInterval);
                            // Рядок з другою доріжкою вищий: бар 2–26px, доріжка 28–42px.
                            const rowHeight = segments.length > 0 ? 'h-11' : 'h-7';
                            return (
                            <tr key={row.employee_id} className={`group relative ${rowHeight}`}>
                                <td className={`sticky left-0 z-20 flex ${rowHeight} items-center gap-1.5 border border-gray-200 bg-white px-1.5 text-xs text-gray-700 transition-colors group-hover:bg-gray-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-300 dark:group-hover:bg-neutral-700`}>
                                    <input
                                        type="checkbox"
                                        checked={zpValue(row)}
                                        onChange={(e) => onToggleZp(row, e.target.checked)}
                                        className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-blue-600"
                                        title="ЗП"
                                    />
                                    <span className="truncate">{row.full_name}</span>
                                </td>
                                {days.map(day => (
                                    <td
                                        key={day.toString()}
                                        className={`relative ${rowHeight} cursor-pointer border border-gray-200 p-0 transition-colors hover:bg-blue-50 dark:border-neutral-700 dark:hover:bg-blue-900/30 ${!isWorkingDay(day) ? 'bg-gray-100 dark:bg-neutral-700/40' : 'group-hover:bg-gray-50 dark:group-hover:bg-neutral-700/60'} ${isSameDay(day, today) ? 'border-r-2 border-r-blue-500 dark:border-r-blue-400' : ''}`}
                                        onClick={() => onCellClick(row.employee_id, day)}
                                        onMouseEnter={() => setHoveredCell(`${row.employee_id}-${day.toString()}`)}
                                        onMouseLeave={() => setHoveredCell(null)}
                                    >
                                        {hoveredCell === `${row.employee_id}-${day.toString()}` && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-blue-50 dark:bg-blue-900/40">
                                                <i className="fa-solid fa-plus text-blue-600 dark:text-blue-400 text-xs"></i>
                                            </div>
                                        )}
                                    </td>
                                ))}
                                {row.absences.filter(abs => !overlayTypeSlugs.has(abs.type_slug)).map(abs => {
                                    const startDate = parseISO(abs.start_date);
                                    const today = new Date();
                                    today.setHours(0, 0, 0, 0);
                                    let endDate;

                                    if (abs.end_date) {
                                        endDate = parseISO(abs.end_date);
                                    } else if (startDate > today) {
                                        endDate = parseISO(abs.start_date);
                                    } else {
                                        endDate = today;
                                    }

                                    const showStart = startDate < dateInterval.start ? dateInterval.start : startDate;
                                    const showEnd = endDate > dateInterval.end ? dateInterval.end : endDate;
                                    if (showStart > showEnd) return null;
                                    const isOpen = !abs.end_date;
                                    const leftOffset = dayOffset(showStart);
                                    const width = (differenceInDays(showEnd, showStart) + 1) * CELL_WIDTH;
                                    const hasDocuments = abs.documents && abs.documents.length > 0;

                                    const getBorderClass = () => {
                                        switch(abs.status_slug) {
                                            case 'pending':
                                                return 'border-2 border-dashed border-gray-400';
                                            case 'approved':
                                                return 'border border-gray-600';
                                            case 'rejected':
                                                return 'border-2 border-red-500';
                                            default:
                                                return 'border border-gray-400';
                                        }
                                    };

                                    return (
                                        <td key={abs.id} className="p-0 absolute pointer-events-none" style={{ left: `${leftOffset}px`, width: `${width}px`, top: '2px' }}>
                                            <HoverTooltip absence={abs} onEdit={onEdit} onDelete={onDelete} onManageDocuments={onManageDocuments}>
                                                <div
                                                    className={`h-6 cursor-pointer flex items-center justify-between px-1 shadow-sm transition-all duration-200 hover:shadow-lg hover:scale-105 hover:z-50 pointer-events-auto text-[9px] ${isOpen ? 'rounded-l-md rounded-r-none' : 'rounded-lg'} ${getBorderClass()}`}
                                                    style={{
                                                        backgroundColor: abs.status_slug === 'pending' ? hexToRgba(getTypeColor(abs.type_slug), 0.2) : getTypeColor(abs.type_slug),
                                                        borderColor: abs.status_slug === 'pending' ? getTypeColor(abs.type_slug) : undefined,
                                                        opacity: 0.85,
                                                        boxSizing: 'border-box'
                                                    }}
                                                    onClick={() => onEdit(abs)}
                                                >
                                                    <div className="flex items-center gap-0.5">
                                                        {(() => {
                                                            const durationDays = differenceInDays(endDate, startDate) + 1;
                                                            return (
                                                                <>
                                                                    {durationDays > 1 && (
                                                                        <span className="bg-white/40 text-[8px] px-0.5 rounded-full font-black text-gray-900 border border-black/10 leading-none py-0.5" title="Тривалість">
                                                                            {durationDays}д
                                                                        </span>
                                                                    )}
                                                                    {abs.travel_days > 0 && (
                                                                        <span className="bg-white/40 text-[8px] px-0.5 rounded-full font-black text-gray-900 border border-black/10 leading-none py-0.5" title="Днів на дорогу">
                                                                            +{abs.travel_days}
                                                                        </span>
                                                                    )}
                                                                </>
                                                            );
                                                        })()}
                                                    </div>
                                                    {(() => {
                                                        const durationDays = differenceInDays(endDate, startDate) + 1;
                                                        if (durationDays > 4) {
                                                            const typeName = absenceTypes.find(t => t.value === abs.type_slug)?.caption || '';
                                                            return (
                                                                <div className="flex-1 flex items-center justify-center px-1">
                                                                    <span className="truncate text-gray-700 text-[9px]" title={typeName}>
                                                                        {typeName}
                                                                    </span>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                    {hasDocuments && (
                                                        <span
                                                            className="flex items-center justify-center gap-0.5 px-0.5 h-3.5 bg-white/40 rounded-full cursor-pointer hover:bg-white/60 transition-colors border border-black/10"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onManageDocuments(abs);
                                                            }}
                                                        >
                                                            <i className="fa-solid fa-paperclip text-gray-900 text-[7px]"></i>
                                                            {abs.documents.length > 1 && <span className="text-gray-900 text-[7px] font-bold">{abs.documents.length}</span>}
                                                        </span>
                                                    )}
                                                </div>
                                            </HoverTooltip>
                                        </td>
                                    );
                                })}
                                {segments.map(segment => {
                                    const [first] = segment.items;
                                    const isSingle = segment.items.length === 1;
                                    const colors = [...new Set(segment.items.map(item => item.color))];
                                    // Кілька підстав різних кольорів — смуги кольорів по черзі.
                                    const background = colors.length > 1
                                        ? `repeating-linear-gradient(135deg, ${colors.map((c, i) => `${c} ${i * 6}px ${(i + 1) * 6}px`).join(', ')})`
                                        : colors[0];
                                    const label = isSingle
                                        ? (first.kind === 'training' ? first.training.name : first.absence.reason)
                                        : groundsLabel(segment.items.length);
                                    const isClickable = isSingle && (first.kind === 'absence' || canOpenTrainings);
                                    const handleClick = () => {
                                        if (!isClickable) return; // кілька підстав — вибір у підказці
                                        if (first.kind === 'absence') onEdit(first.absence);
                                        else navigate(trainingHref(first.training.id));
                                    };
                                    return (
                                        <td key={segment.start.getTime()} className="p-0 absolute pointer-events-none"
                                            style={{ left: `${dayOffset(segment.start)}px`, width: `${(differenceInDays(segment.end, segment.start) + 1) * CELL_WIDTH}px`, top: '28px' }}>
                                            <HoverTooltip renderCard={(hide) => (
                                                <GroundsCard segment={segment} absenceTypes={absenceTypes} canOpenTrainings={canOpenTrainings}
                                                             onEdit={onEdit} onDelete={onDelete} hide={hide} />
                                            )}>
                                                <div
                                                    className={`pointer-events-auto mx-px flex h-3.5 items-center gap-1 rounded-full px-1.5 shadow-sm transition-all duration-200 hover:z-50 hover:scale-105 ${isClickable ? 'cursor-pointer' : 'cursor-help'}`}
                                                    style={{ background, opacity: isSingle && first.pending ? 0.5 : 0.9 }}
                                                    onClick={handleClick}
                                                >
                                                    {!isSingle && <i className="fa-solid fa-layer-group text-[7px] text-white" aria-hidden="true"></i>}
                                                    {isSingle && first.kind === 'training' && <i className="fa-solid fa-graduation-cap text-[7px] text-white" aria-hidden="true"></i>}
                                                    {label && (
                                                        <span className="min-w-0 flex-1 truncate text-[7px] font-semibold leading-none text-white">{label}</span>
                                                    )}
                                                </div>
                                            </HoverTooltip>
                                        </td>
                                    );
                                })}
                            </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}, (prev, next) => {
    return prev.calendarData === next.calendarData &&
           prev.days === next.days &&
           prev.isLoading === next.isLoading &&
           prev.dateInterval === next.dateInterval &&
           prev.workingDays === next.workingDays &&
           prev.absenceTypes === next.absenceTypes &&
           prev.canOpenTrainings === next.canOpenTrainings;
});

CalendarView.propTypes = {
    days: PropTypes.arrayOf(PropTypes.instanceOf(Date)).isRequired,
    dateInterval: PropTypes.shape({
        start: PropTypes.instanceOf(Date),
        end: PropTypes.instanceOf(Date),
    }).isRequired,
    calendarData: PropTypes.arrayOf(PropTypes.shape({
        employee_id: PropTypes.number,
        full_name: PropTypes.string,
        zp: PropTypes.bool,
        absences: PropTypes.array,
        trainings: PropTypes.array,
    })).isRequired,
    isLoading: PropTypes.bool.isRequired,
    holidays: PropTypes.array,
    getTypeColor: PropTypes.func.isRequired,
    absenceTypes: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string,
        caption: PropTypes.string,
        color: PropTypes.string,
        is_overlay: PropTypes.bool,
    })).isRequired,
    onCellClick: PropTypes.func.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    onManageDocuments: PropTypes.func.isRequired,
    zpValue: PropTypes.func.isRequired,
    onToggleZp: PropTypes.func.isRequired,
    workingDays: PropTypes.arrayOf(PropTypes.number).isRequired,
    canOpenTrainings: PropTypes.bool,
};

export default CalendarView;
