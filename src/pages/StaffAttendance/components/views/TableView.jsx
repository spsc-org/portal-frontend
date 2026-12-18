import PropTypes from 'prop-types';
import { Link } from 'react-router';
import Button from "../../../../components/Buttons/Button.jsx"
import { format, parseISO, differenceInDays } from 'date-fns';
import { ABSENCE_STATUS_CONFIG } from '../../constants/attendanceConfig.js';
import { twMerge } from "tailwind-merge";
import { TABLE, TABLE_WRAP, TD, TD_EMPTY, TH, TR } from "../../../../components/Table/tableStyles.js";
import { trainingHref } from '../../model/calendarLane.js';

/**
 * Курс реєстру "Навчання" (row.trainings) — не заявка: без статусу, документів
 * і дій заявки; назва веде на курс (якщо є право перегляду реєстру).
 */
const TrainingRow = ({ item, color, canOpenTrainings }) => {
    const { training } = item;
    const startDate = parseISO(training.start_date);
    const endDate = parseISO(training.end_date);
    const name = canOpenTrainings
        ? <Link to={trainingHref(training.id)} className="font-medium text-blue-700 hover:underline dark:text-blue-400">{training.name}</Link>
        : <span className="font-medium text-gray-900 dark:text-gray-100">{training.name}</span>;
    return (
        <tr className={TR}>
            <td className={TD}>{item.full_name}</td>
            <td className={TD}>
                <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
                    <span className="text-gray-900 dark:text-gray-100">Курси</span>
                </div>
            </td>
            <td className={TD}>{format(startDate, 'dd.MM.yyyy')}</td>
            <td className={TD}>{format(endDate, 'dd.MM.yyyy')}</td>
            <td className={twMerge(TD, "text-center font-medium")}>{differenceInDays(endDate, startDate) + 1}</td>
            <td className={twMerge(TD, "text-center")}><span className="text-gray-600 dark:text-gray-400">—</span></td>
            <td className={TD}>
                <span className="whitespace-nowrap px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700 dark:bg-neutral-700 dark:text-gray-200">Реєстр навчань</span>
            </td>
            <td className={twMerge(TD, "max-w-xs truncate")}>
                {name}{training.company && <span className="text-gray-600 dark:text-gray-400"> · {training.company}</span>}
            </td>
            <td className={TD}></td>
        </tr>
    );
};

const TableView = ({ calendarData, isLoading, onEdit, onDelete, onManageDocuments, absenceTypes, canOpenTrainings }) => {
    if (isLoading) {
        return (
            <div className={TABLE_WRAP}>
                <div className={TD_EMPTY}>Завантаження…</div>
            </div>
        );
    }

    const allAbsences = calendarData
        .flatMap(row =>
            row.absences.map(abs => ({
                ...abs,
                employee_id: row.employee_id,
                full_name: row.full_name,
            })).concat((row.trainings || []).map(training => ({
                isTraining: true,
                training,
                start_date: training.start_date,
                employee_id: row.employee_id,
                full_name: row.full_name,
            })))
        )
        .sort((a, b) => {
            if (a.full_name !== b.full_name) {
                return a.full_name.localeCompare(b.full_name);
            }
            return new Date(b.start_date) - new Date(a.start_date);
        });

    const getStatusBadgeColor = (status) => {
        return ABSENCE_STATUS_CONFIG[status]?.badge || 'bg-gray-100 text-gray-800';
    };

    const getStatusLabel = (status) => {
        return ABSENCE_STATUS_CONFIG[status]?.label || status;
    };

    const getTypeName = (typeSlug) => {
        return absenceTypes.find(t => t.value === typeSlug)?.caption || typeSlug;
    };

    return (
        <div data-i-doc="view:staff-attendance-table-view" className={TABLE_WRAP}>
                <table className={twMerge(TABLE, "w-full")}>
                    <thead>
                        <tr>
                            <th className={twMerge(TH, "text-left")}>Співробітник</th>
                            <th className={twMerge(TH, "text-left")}>Тип</th>
                            <th className={twMerge(TH, "text-left")}>Початок</th>
                            <th className={twMerge(TH, "text-left")}>Кінець</th>
                            <th className={twMerge(TH, "text-center")}>Днів</th>
                            <th className={twMerge(TH, "text-center")}>На дорогу</th>
                            <th className={twMerge(TH, "text-left")}>Статус</th>
                            <th className={twMerge(TH, "text-left")}>Примітка</th>
                            <th className={twMerge(TH, "text-center")}>Дії</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allAbsences.length === 0 ? (
                            <tr>
                                <td colSpan={9} className={TD_EMPTY}>
                                    Немає записів
                                </td>
                            </tr>
                        ) : (
                            allAbsences.map(abs => {
                                if (abs.isTraining) {
                                    return <TrainingRow key={`training-${abs.training.id}-${abs.employee_id}`} item={abs}
                                                        color={absenceTypes.find(t => t.value === 'training_courses')?.color || '#ccc'}
                                                        canOpenTrainings={canOpenTrainings} />;
                                }
                                const startDate = parseISO(abs.start_date);
                                const endDate = abs.end_date ? parseISO(abs.end_date) : startDate;
                                const duration = differenceInDays(endDate, startDate) + 1;

                                return (
                                    <tr key={abs.id} className={twMerge(TR, "cursor-pointer")} onDoubleClick={() => onEdit(abs)}>
                                        <td className={TD}>{abs.full_name}</td>
                                        <td className={TD}>
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="w-3 h-3 rounded-sm"
                                                    style={{ backgroundColor: absenceTypes.find(t => t.value === abs.type_slug)?.color || '#ccc' }}
                                                />
                                                <span className="text-gray-900 dark:text-gray-100">{getTypeName(abs.type_slug)}</span>
                                            </div>
                                        </td>
                                        <td className={TD}>
                                            {format(startDate, 'dd.MM.yyyy')}
                                        </td>
                                        <td className={TD}>
                                            {abs.end_date ? format(endDate, 'dd.MM.yyyy') : <span className="italic">без дати</span>}
                                        </td>
                                        <td className={twMerge(TD, "text-center font-medium")}>
                                            {duration}
                                        </td>
                                        <td className={twMerge(TD, "text-center")}>
                                            {abs.travel_days > 0 ? (
                                                <span className="text-gray-900 dark:text-gray-100 font-medium">+{abs.travel_days}</span>
                                            ) : (
                                                <span className="text-gray-600">—</span>
                                            )}
                                        </td>
                                        <td className={TD}>
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadgeColor(abs.status_slug)}`}>
                                                {getStatusLabel(abs.status_slug)}
                                            </span>
                                        </td>
                                        <td className={twMerge(TD, "max-w-xs truncate")}>
                                            {abs.reason || '—'}
                                        </td>
                                        <td className={TD}>
                                            <div className="flex items-center justify-center gap-2">
                                                <Button
                                                    variant="text"
                                                    color="blue"
                                                    size="sm"
                                                    className="px-2"
                                                    onClick={() => onEdit(abs)}
                                                    title="Редагувати">
                                                    <i className="fa-solid fa-pen text-xs"></i>
                                                </Button>
                                                <Button
                                                    variant="text"
                                                    color="gray"
                                                    size="sm"
                                                    className="px-2"
                                                    onClick={() => onManageDocuments(abs)}
                                                    title="Документи">
                                                    <i className="fa-solid fa-paperclip text-xs"></i>
                                                </Button>
                                                <Button
                                                    variant="text"
                                                    color="red"
                                                    size="sm"
                                                    className="px-2"
                                                    onClick={() => onDelete(abs)}
                                                    title="Видалити">
                                                    <i className="fa-solid fa-trash text-xs"></i>
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
    );
};

TableView.propTypes = {
    calendarData: PropTypes.arrayOf(PropTypes.shape({
        employee_id: PropTypes.number,
        full_name: PropTypes.string,
        absences: PropTypes.array,
    })).isRequired,
    isLoading: PropTypes.bool.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    onManageDocuments: PropTypes.func.isRequired,
    canOpenTrainings: PropTypes.bool,
    absenceTypes: PropTypes.arrayOf(PropTypes.shape({
        value: PropTypes.string,
        caption: PropTypes.string,
        color: PropTypes.string,
    })).isRequired,
};

export default TableView;
