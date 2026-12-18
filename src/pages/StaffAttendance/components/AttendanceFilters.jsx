import PropTypes from 'prop-types';
import { Popover, PopoverHandler, PopoverContent } from "@material-tailwind/react"
import { format, addMonths, subMonths } from 'date-fns';
import { uk } from 'date-fns/locale';
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { twMerge } from "tailwind-merge";
import ChipToggle from "../../../components/fields/ChipToggle.jsx";
import MultiSelectChip from "../../../components/fields/MultiSelectChip.jsx";
import { TABLE_BAR } from "../../../components/Table/tableStyles.js";
import { RANGE_TYPES } from '../constants/attendanceConfig.js';

const RANGE_MONTHS = { '1m': 1, '2m': 2, '3m': 3, '6m': 6, '1y': 12 };

// Portal UI kit: сегментований контрол / навігатор періоду — h-8, radius-lg, border-default.
const GROUP = "inline-flex h-8 items-center overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-neutral-600 dark:bg-neutral-900";
const NAV_BTN = "flex h-full w-8 items-center justify-center text-gray-600 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-neutral-700 dark:hover:text-blue-300";
const SEGMENT = "flex h-full items-center px-2.5 text-xs font-medium transition-colors";
const SEGMENT_IDLE = "text-gray-600 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-300 dark:hover:bg-neutral-700 dark:hover:text-blue-300";
const SEGMENT_ACTIVE = "bg-blue-600 text-white";
const DIVIDER = <span className="mx-0.5 h-5 w-px bg-gray-200 dark:bg-neutral-700" aria-hidden="true"></span>;

// Види відсутності — enum без id (ключ — value); MultiSelectChip порівнює за id.
const withTypeId = (type) => ({ ...type, id: type.value });

const AttendanceFilters = ({ dateInterval, rangeType, setRangeType, filters, setFilters, setCurrentDate, currentDate, options }) => {
    const months = RANGE_MONTHS[rangeType] ?? 12;
    const handlePrev = () => setCurrentDate(subMonths(currentDate, months));
    const handleNext = () => setCurrentDate(addMonths(currentDate, months));

    return (
        <div data-i-doc="widget:staff-attendance-filters" className={twMerge(TABLE_BAR, "mb-3 gap-1.5")}>
            <div className={GROUP}>
                <button type="button" onClick={handlePrev} className={NAV_BTN} title="Попередній період" aria-label="Попередній період">
                    <i className="fa-solid fa-chevron-left text-xs"></i>
                </button>
                <Popover placement="bottom">
                    <PopoverHandler>
                        <button type="button" className="flex h-full min-w-[13rem] items-center justify-center gap-1.5 border-x border-gray-200 px-3 text-xs font-semibold text-gray-800 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:border-neutral-600 dark:text-gray-200 dark:hover:bg-neutral-700 dark:hover:text-blue-300">
                            <i className="fa-regular fa-calendar text-gray-500 dark:text-gray-400"></i>
                            {format(dateInterval.start, 'd MMMM', { locale: uk })} – {format(dateInterval.end, 'd MMMM yyyy', { locale: uk })}
                        </button>
                    </PopoverHandler>
                    <PopoverContent className="z-50 border border-gray-200 p-2 shadow-lg dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-200">
                        <DayPicker mode="single" locale={uk} onSelect={(date) => date && setCurrentDate(date)} className="m-0" />
                    </PopoverContent>
                </Popover>
                <button type="button" onClick={handleNext} className={NAV_BTN} title="Наступний період" aria-label="Наступний період">
                    <i className="fa-solid fa-chevron-right text-xs"></i>
                </button>
            </div>

            <div className={GROUP} role="group" aria-label="Тривалість періоду">
                {RANGE_TYPES.map((r) => (
                    <button
                        key={r}
                        type="button"
                        onClick={() => setRangeType(r)}
                        aria-pressed={rangeType === r}
                        className={`${SEGMENT} ${rangeType === r ? SEGMENT_ACTIVE : SEGMENT_IDLE}`}
                    >
                        {r}
                    </button>
                ))}
            </div>

            {DIVIDER}

            <MultiSelectChip
                label="Види відсутності"
                icon="fa-regular fa-tags"
                options={options.absence_types.map(withTypeId)}
                value={filters.types.map(withTypeId)}
                onChange={(val) => setFilters(prev => ({ ...prev, types: val }))}
            />
            <MultiSelectChip
                label="Співробітники"
                icon="fa-regular fa-user"
                options={options.users}
                value={filters.users}
                onChange={(val) => setFilters(prev => ({ ...prev, users: val }))}
            />
            <ChipToggle
                active={Boolean(filters.include_deleted)}
                onClick={() => setFilters(prev => ({ ...prev, include_deleted: !prev.include_deleted }))}
                icon="fa-regular fa-trash-can"
                label="Показати видалених"
                color="amber"
            />
        </div>
    );
};

AttendanceFilters.propTypes = {
    dateInterval: PropTypes.shape({
        start: PropTypes.instanceOf(Date),
        end: PropTypes.instanceOf(Date),
    }).isRequired,
    rangeType: PropTypes.string.isRequired,
    setRangeType: PropTypes.func.isRequired,
    filters: PropTypes.shape({
        types: PropTypes.array,
        users: PropTypes.array,
        include_deleted: PropTypes.bool,
    }).isRequired,
    setFilters: PropTypes.func.isRequired,
    currentDate: PropTypes.instanceOf(Date).isRequired,
    setCurrentDate: PropTypes.func.isRequired,
    options: PropTypes.shape({
        absence_types: PropTypes.array,
        users: PropTypes.array,
    }).isRequired,
};

export default AttendanceFilters;
