// staff-trainings.read / .manage — окрема сторінка прав (як staff-clearances).
// Обидва — прості true/false, без individual-скоупу. `manage` також дозволяє
// додавати нове місце проведення inline у формі курсу.
const trainingsPage = (auth) => auth?.user?.permissions?.pages?.["staff-trainings"] ?? {};

export const canViewTrainings = (auth) => trainingsPage(auth).read === true;

export const canManageTrainings = (auth) => trainingsPage(auth).manage === true;
