import {useState} from "react";
import {DayPicker, getDefaultClassNames, UI} from "react-day-picker";
import "react-day-picker/style.css";
import {uk} from "react-day-picker/locale";
import {format} from "date-fns";
import { Popover, PopoverContent, PopoverHandler } from "@material-tailwind/react"
import Button from "../Buttons/Button.jsx"

const DatePicker = ({
                        label = '',
                        value = undefined,
                        placeholder = 'Оберіть дату',
                        disabled = false,
                        onChange,
                        error = '',
                        size = 'sm',
                    }) => {

    // Контрольований компонент: показує лише `value`. Раніше поле було некерованим
    // (defaultValue + ref) і текст оновлювався тільки для непорожнього value —
    // скидання дати ззовні або зняття вибору кліком по обраному дню лишало стару дату.
    const date = value ? new Date(value) : undefined;
    const valid = date && !Number.isNaN(date.getTime());
    const defaultClassNames = getDefaultClassNames();
    const today = new Date();
    const [month, setMonth] = useState(valid ? date : today);
    const time = valid ? date.getTime() : null;

    // Календар відкривається на місяці обраної дати (зокрема після зміни value ззовні) —
    // підлаштування стану під час рендера, без ефекту.
    const [shownTime, setShownTime] = useState(time);
    if (time !== shownTime) {
        setShownTime(time);
        if (time !== null) setMonth(new Date(time));
    }

    const handleReset = () => onChange(undefined)
    const handleSelect = (selected) => onChange(selected)

    const footer = (
        <div className="flex gap-x-2">
            <Button size={"sm"} variant="outlined" onClick={() => setMonth(today)}>
                Поточний місяць
            </Button>
            <Button size={"sm"} onClick={handleReset}>
                Очистити
            </Button>

        </div>
    );


    return (
        <div className="relative w-full">
            <Popover placement="bottom-start">
                <PopoverHandler>
                    <div className="w-full">
                        <label htmlFor="data-picker"
                               className={`block text-${size} text-gray-600 dark:text-gray-300`}>{label}
                        </label>
                        <input autoComplete="one-time-code" name="data-picker" disabled={disabled} readOnly
                               value={valid ? format(date, "dd.MM.yyyy") : ""}
                               placeholder={placeholder}
                               className={`${!disabled ? 'cursor-pointer' : ''} w-full rounded-md border px-3 ${size === "xs" ? "h-9 py-0" : "py-2"} text-${size} text-gray-800 placeholder:text-gray-500 shadow-sm transition duration-300 ease focus:outline-none focus:ring-1 disabled:bg-gray-200 dark:disabled:bg-neutral-800 dark:border-neutral-600 dark:bg-neutral-900 dark:text-gray-300 dark:placeholder:text-gray-400 ${error ? 'border-red-500 focus:border-red-600 focus:ring-red-300 dark:border-red-500' : 'border-gray-200 hover:border-gray-400 focus:border-blue-500 focus:ring-blue-300 dark:focus:border-blue-300'}`}/>
                        <span className="text-sm font-medium text-red-500">{error}</span>
                    </div>
                </PopoverHandler>
                <PopoverContent
                    className="p-4 bg-white dark:bg-neutral-800 dark:text-gray-200 border-0 shadow-lg">
                    <DayPicker
                        mode="single"
                        month={month}
                        onMonthChange={setMonth}
                        captionLayout="dropdown"
                        firstWeekContainsDate={1}
                        timeZone="Europe/Kyiv"
                        weekStartsOn={1}
                        numberOfMonths={1}
                        startMonth={new Date(1970, 0)}
                        locale={uk}
                        onSelect={handleSelect}
                        selected={valid ? date : undefined}
                        classNames={{
                            [UI.MonthsDropdown]: `${defaultClassNames.months_dropdown} dark:bg-neutral-800`,
                            [UI.YearsDropdown]: `${defaultClassNames.years_dropdown} dark:bg-neutral-800`
                        }}
                        footer={footer}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
};

export default DatePicker;
