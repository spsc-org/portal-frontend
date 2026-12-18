import PropTypes from 'prop-types';
import { Link } from 'react-router';
import { Card } from "@material-tailwind/react";
import { format, parseISO } from 'date-fns';
import IconButton from "../../../components/Buttons/IconButton.jsx";
import { ABSENCE_STATUS_CONFIG } from '../constants/attendanceConfig.js';
import { groundsLabel, trainingHref } from '../model/calendarLane.js';

const formatDate = (value) => format(parseISO(value), 'dd.MM.yyyy');

const Swatch = ({ color }) => (
    <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true"></span>
);

/** Курс реєстру "Навчання": назва — посилання на курс (якщо є право перегляду реєстру). */
const TrainingGround = ({ item, canOpenTrainings, hide }) => {
    const { training } = item;
    return (
        <div className="flex gap-2">
            <Swatch color={item.color} />
            <div className="min-w-0 flex-1">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">Курси</div>
                {canOpenTrainings ? (
                    <Link to={trainingHref(training.id)} onClick={hide}
                          className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                        {training.name}
                        <i className="fa-regular fa-arrow-up-right-from-square ml-1 text-[9px]" aria-hidden="true"></i>
                    </Link>
                ) : (
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{training.name}</span>
                )}
                <div className="text-gray-700 dark:text-gray-300">
                    {formatDate(training.start_date)} — {formatDate(training.end_date)}
                    {training.company && <> · {training.company}</>}
                </div>
            </div>
        </div>
    );
};

/** Оверлей-заявка ("Курси та навчання" / "Виїзд за межі гарнізону") — з діями заявки. */
const AbsenceGround = ({ item, absenceTypes, onEdit, onDelete, hide }) => {
    const { absence } = item;
    const caption = absenceTypes.find(t => t.value === absence.type_slug)?.caption || absence.type_slug;
    const status = ABSENCE_STATUS_CONFIG[absence.status_slug]?.label;
    return (
        <div className="flex gap-2">
            <Swatch color={item.color} />
            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
                        {caption}{status && <> · {status}</>}
                    </div>
                    <div className="-mt-1 flex shrink-0">
                        <IconButton variant="text" size="sm" className="h-6 w-6" aria-label="Редагувати"
                                    onClick={() => { onEdit(absence); hide(); }}>
                            <i className="fa-solid fa-pencil text-[10px]"></i>
                        </IconButton>
                        <IconButton variant="text" size="sm" color="error" className="h-6 w-6" aria-label="Видалити"
                                    onClick={() => { onDelete(absence); hide(); }}>
                            <i className="fa-solid fa-trash text-[10px]"></i>
                        </IconButton>
                    </div>
                </div>
                {absence.reason && <div className="font-semibold text-gray-900 dark:text-gray-100">{absence.reason}</div>}
                <div className="text-gray-700 dark:text-gray-300">
                    {formatDate(absence.start_date)} — {absence.end_date ? formatDate(absence.end_date) : '...'}
                </div>
            </div>
        </div>
    );
};

/** Підказка відрізка другої доріжки календаря: усі підстави, що діють на ці дні. */
const GroundsCard = ({ segment, absenceTypes, canOpenTrainings, onEdit, onDelete, hide }) => (
    <Card className="pointer-events-auto flex w-72 flex-col gap-2 border border-gray-200 p-3 text-xs shadow-2xl dark:border-neutral-700">
        {segment.items.length > 1 && (
            <div className="border-b border-gray-200 pb-1 font-bold text-gray-900 dark:border-neutral-700 dark:text-gray-100">
                {groundsLabel(segment.items.length)} · {format(segment.start, 'dd.MM')}
                {segment.end > segment.start && <> — {format(segment.end, 'dd.MM')}</>}
            </div>
        )}
        {segment.items.map(item => item.kind === 'training'
            ? <TrainingGround key={item.key} item={item} canOpenTrainings={canOpenTrainings} hide={hide} />
            : <AbsenceGround key={item.key} item={item} absenceTypes={absenceTypes} onEdit={onEdit} onDelete={onDelete} hide={hide} />
        )}
    </Card>
);

GroundsCard.propTypes = {
    segment: PropTypes.shape({
        start: PropTypes.instanceOf(Date).isRequired,
        end: PropTypes.instanceOf(Date).isRequired,
        items: PropTypes.array.isRequired,
    }).isRequired,
    absenceTypes: PropTypes.array.isRequired,
    canOpenTrainings: PropTypes.bool,
    onEdit: PropTypes.func.isRequired,
    onDelete: PropTypes.func.isRequired,
    hide: PropTypes.func.isRequired,
};

export default GroundsCard;
