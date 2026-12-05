<?php

return [

    /*
    |--------------------------------------------------------------------------
    | School week
    |--------------------------------------------------------------------------
    |
    | Working days as day_of_week numbers (0 = Sunday … 6 = Saturday, the same
    | numbering Carbon uses). Admins can override this at runtime with the
    | `timetable_days` setting (comma-separated, e.g. "0,1,2,3,4,5").
    |
    */
    'days' => [0, 1, 2, 3, 4, 5],

    /*
    | Labels for every possible day_of_week value.
    */
    'day_labels' => [
        0 => 'Sunday',
        1 => 'Monday',
        2 => 'Tuesday',
        3 => 'Wednesday',
        4 => 'Thursday',
        5 => 'Friday',
        6 => 'Saturday',
    ],

    /*
    | Timezone used to work out "today" and the current period.
    */
    'timezone' => env('TIMETABLE_TIMEZONE', 'Asia/Kathmandu'),
];
