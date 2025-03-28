
ALTER TABLE development_plans
ADD COLUMN learning_path_ids INTEGER[] DEFAULT '{}',
ADD COLUMN duration INTEGER,
ADD COLUMN focus_areas TEXT[] DEFAULT '{}';

ALTER TABLE development_goals
ADD COLUMN specific TEXT,
ADD COLUMN measurable TEXT,
ADD COLUMN achievable TEXT,
ADD COLUMN relevant TEXT,
ADD COLUMN time_bound TEXT;
