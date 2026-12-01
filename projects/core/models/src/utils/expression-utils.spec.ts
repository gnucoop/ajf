import {
  MainForm,
  evaluateExpression,
  getArgumentNames,
  ALL_VALUES_OF,
  SUM,
  MEAN,
  COUNT_FORMS,
  JOIN_FORMS,
  FILTER_BY,
  ADD_DAYS,
  DAYS_DIFF,
  FIRST,
  LAST,
  GET_AGE,
  APPLY_LABELS,
  MEDIAN,
  MODE,
  ROUND,
  GET_LABELS,
  QUANTILE,
  HISTOGRAM,
  HISTOGRAM_LABELS,
} from './expression-utils';

const schema = {
  choicesOrigins: [
    {
      name: 'testorigin',
      choices: [
        {
          value: 'choiceValue1',
          label: 'choiceLabel1',
        },
        {
          value: 'choiceValue2',
          label: 'choiceLabel2',
        },
      ],
    },
    {
      name: 'testorigin2',
      choices: [
        {
          value: 'choiceValue1',
          label: 'choiceLabel1.2',
        },
        {
          value: 'choiceValue2',
          label: 'choiceLabel2.2',
        },
      ],
    },
  ],
  nodes: [
    {
      parent: 0,
      id: 1,
      name: 'slidetest',
      label: 'slide test',
      nodeType: 3,
      nodes: [
        {
          parent: 1,
          id: 1001,
          name: 'single_choice',
          label: 'Test field',
          nodeType: 0,
          fieldType: 4,
          choicesOriginRef: 'testorigin',
        },
      ],
    },
    {
      parent: 1,
      id: 2,
      name: 'slidetest_multi',
      label: 'slide test multi',
      nodeType: 4,
      nodes: [
        {
          parent: 2,
          id: 2001,
          name: 'multiple_choice',
          label: 'Test field multi',
          nodeType: 0,
          fieldType: 5,
          choicesOriginRef: 'testorigin',
        },
      ],
    },
  ],
};

const forms: MainForm[] = [
  {
    created_at: '0000-00-00',
    dino_created_at: '0000-00-00',
    dog_name: 'dog1',
    dog_puppies: 3,
    dog_years: 5,
    dog_point: 0.1,
    to_check: true,
    single_choice: 'choiceValue1',
    reps: {'rep_1': [{dog_type: 'dogtype1', score: 3, multiple_choice: ['choiceValue2'] as any}]},
  },
  {
    created_at: '2023-02-19',
  },
  {
    created_at: '9999-99-99',
    dino_created_at: '9999-99-99',
    dog_name: 'dog2',
    to_check: true,
    dog_puppies: 2,
    dog_years: 8,
    dog_point: 0.2,
    reps: {
      'rep_1': [{dog_type: 'dogtype1', score: 6}],
      'rep_2': [{dog_type: 'dogtype2', score: 4}],
    },
  },
  {
    dog_name: 'dog3',
    dog_years: 11,
    to_check: true,
    reps: {'rep_1': [{dog_type: 'dogtype1', score: 5}]},
  },
  {
    dog_name: 'dog4',
    dog_puppies: 1,
    dog_years: 7,
    reps: {'rep_1': [{dog_type: 'dogtype1', score: 1}]},
  },
];

describe('ALL_VALUES_OF', () => {
  it('should get all values by key in dataset', () => {
    const result = ALL_VALUES_OF(forms, 'dog_name');
    const dogs = 4;
    expect(result.length).toBe(dogs);
    for (let i = 1; i <= dogs; i++) {
      expect(result).toContain(`dog${i}`);
    }
  });
});

describe('SUM', () => {
  it('should sum the values of one field in dataset', () => {
    const result = SUM(forms, 'dog_puppies', (form: any) => form.to_check === true);
    const dog_puppies = 5;
    expect(result).toBe(dog_puppies);
  });

  it('should sum the values of one field in repeating slide', () => {
    const result = SUM(forms, 'score', (form: any) => form.to_check === true);
    const score = 18;
    expect(result).toBe(score);
  });

  it('should sum the values of one field in repeating slide with condition in rep slide', () => {
    const result = SUM(forms, 'score', 'dog_type === "dogtype1"');
    const score = 15;
    expect(result).toBe(score);
  });
  it('should sum the values with corrent decimal numbers', () => {
    const result = SUM(forms, 'dog_point', 'to_check === true');
    const score = 0.3;
    expect(result).toBe(score);
  });
});

describe('COUNT_FORMS', () => {
  it('should count the forms in dataset with condition', () => {
    const result = COUNT_FORMS(forms, 'to_check === true');
    const count = 3;
    expect(result).toBe(count);
  });

  it('should count the forms with condition in repeating slide', () => {
    const result = COUNT_FORMS(forms, 'dog_type === "dogtype1"');
    const count = 4;
    expect(result).toBe(count);
  });
});

describe('MEAN', () => {
  it('should calculate the mean of a value in dataset', () => {
    const result = MEAN(forms, 'dog_puppies');
    const dog_puppies_mean = 2;
    expect(result).toBe(dog_puppies_mean);
  });
});

describe('MEDIAN', () => {
  it('should calculate the median of a value in dataset', () => {
    const result = MEDIAN(forms, 'dog_puppies');
    const dog_puppies_median = 2;
    expect(result).toBe(dog_puppies_median);
    const resultY = MEDIAN(forms, 'dog_years');
    const dog_years_median = 7.5;
    expect(resultY).toBe(dog_years_median);
  });
});

describe('QUANTILE', () => {
  const values = [5, 7, 8, 11].map(v => ({x: v}));
  it('interpolates between ranks', () => {
    expect(QUANTILE(values, 'x', 0.25)).toBe(6.5);
    expect(QUANTILE(values, 'x', 0.5)).toBe(7.5);
    expect(QUANTILE(values, 'x', 0.75)).toBe(8.75);
    expect(QUANTILE(values, 'x', 0)).toBe(5);
    expect(QUANTILE(values, 'x', 1)).toBe(11);
  });
  it('reads the values of the repetitions', () => {
    const repForms = [{reps: {s: [{x: 1}, {x: 3}]}}] as any;
    expect(QUANTILE(repForms, 'x', 0.5)).toBe(2);
  });
  it('returns NaN with no values or a quantile outside [0, 1]', () => {
    expect(QUANTILE([{y: 1}], 'x', 0.5)).toBeNaN();
    expect(QUANTILE(values, 'x', 2)).toBeNaN();
  });
});

describe('HISTOGRAM', () => {
  const values = [0, 1, 2.5, 5, 9.99, 10].map(v => ({x: v}));
  it('counts the values in equal-width bins, the maximum in the last one', () => {
    expect(HISTOGRAM(values, 'x')).toEqual([1, 1, 1, 0, 0, 1, 0, 0, 0, 2]);
    expect(HISTOGRAM(values, 'x', 2)).toEqual([3, 3]);
  });
  it('labels the bins', () => {
    expect(HISTOGRAM_LABELS(values, 'x', 2)).toEqual(['0 – 5', '5 – 10']);
    expect(HISTOGRAM_LABELS([{x: 1}, {x: 2}], 'x', 3)).toEqual([
      '1 – 1.33',
      '1.33 – 1.67',
      '1.67 – 2',
    ]);
  });
  it('uses a single bin when all values are equal', () => {
    expect(HISTOGRAM([{x: 4}, {x: 4}], 'x')).toEqual([2]);
    expect(HISTOGRAM_LABELS([{x: 4}, {x: 4}], 'x')).toEqual(['4']);
  });
  it('returns empty arrays with no values', () => {
    expect(HISTOGRAM([{y: 1}], 'x')).toEqual([]);
    expect(HISTOGRAM_LABELS([], 'x')).toEqual([]);
  });
});

describe('JOIN_FORMS', () => {
  it('JOIN_FORMS', () => {
    const age = [
      {name: 'pippo', age: 10},
      {name: 'pluto', age: 20},
    ];
    const gender = [
      {name: 'pippo', gender: 'm'},
      {name: 'pluto', gender: 'm'},
    ];
    const expected = [
      {name: 'pippo', age: 10, gender: 'm', reps: {}},
      {name: 'pluto', age: 20, gender: 'm', reps: {}},
    ];
    const result = JOIN_FORMS(age, gender, 'name');
    expect(result).toEqual(expected);
  });
});

describe('FILTER_BY', () => {
  it('FILTER_BY', () => {
    const nums = [
      {num: 1},
      {num: 2},
      {num: 3},
      {ajf_foo_count: 2, reps: {foo: [{num: 4}, {num: 0}]}},
    ] as MainForm[];
    const expected = [
      {num: 3, reps: {}},
      {ajf_foo_count: 1, reps: {foo: [{num: 4}]}},
    ] as MainForm[];
    const result = FILTER_BY(nums, 'num > 2');
    expect(result).toEqual(expected);
  });
});

describe('MAP', () => {
  it('MAP', () => {
    const forms = [{menu: ['pizza', 'fries']}, {menu: ['pizza', 'burger']}];
    const items = ['pizza', 'fries', 'cheese'];
    const result = evaluateExpression(
      'MAP(items, (elem) => COUNT_FORMS(forms, (form) => INCLUDES(form.menu, elem)))',
      {forms, items},
    );
    expect(result).toEqual([2, 1, 0]);
  });
});

describe('date functions', () => {
  it('ADD_DAYS', () => {
    expect(ADD_DAYS('2000-12-31', 1)).toBe('2001-01-01');
    expect(ADD_DAYS('2000-12-30', -15)).toBe('2000-12-15');
  });
  it('DAYS_DIFF', () => {
    expect(DAYS_DIFF('2000-12-31', '2000-12-29')).toBe(2);
    expect(DAYS_DIFF('1998-12-31', '1999-12-31')).toBe(-365);
  });
});

describe('FIRST/LAST', () => {
  it('FIRST', () => {
    expect(FIRST(forms, 'dog_name')).toBe('dog1');
  });
  it('LAST', () => {
    expect(LAST(forms, (f: any) => f.dog_name, 'created_at')).toBe('dog2');
  });
});

describe('GET_AGE', () => {
  it("GET_AGE('1989-02-19', '1989-02-19')", () => {
    expect(GET_AGE('1989-02-19', '1989-02-19')).toBe(0);
  });
  it("GET_AGE('1989-02-19', '1989-02-18')", () => {
    expect(GET_AGE('1989-02-19', '1989-02-18')).toBe(-1);
  });
  it("GET_AGE('1989-02-19', '1992-06-15')", () => {
    expect(GET_AGE('1989-02-19', '1992-06-15')).toBe(3);
  });
  it("GET_AGE('1989-02-19', '2023-06-15')", () => {
    expect(GET_AGE('1989-02-19', '2023-06-15')).toBe(34);
  });
});

describe('APPLY_LABELS', () => {
  it('APPLY_LABELS', () => {
    const form = APPLY_LABELS(forms, schema, ['single_choice', 'multiple_choice'])[0] as any;
    expect(form.single_choice).toBe('choiceLabel1');
    expect(form.reps.rep_1[0].multiple_choice[0]).toBe('choiceLabel2');
  });
});

describe('GET_LABELS', () => {
  it('GET_LABELS', () => {
    const form = GET_LABELS(schema, ['choiceValue1', 'choiceValue2']);
    expect(form[0]).toBe('choiceLabel1.2');
    expect(form[1]).toBe('choiceLabel2.2');

    const form2 = GET_LABELS(schema, ['choiceValue1', 'choiceValue2'], 'testorigin');
    expect(form2[0]).toBe('choiceLabel1');
    expect(form2[1]).toBe('choiceLabel2');
  });
});

describe('MODE', () => {
  it('should calculate the mode of a value in dataset', () => {
    const result = MODE(forms, 'dog_puppies');
    const dog_puppies_mode = 1;
    expect(result).toBe(dog_puppies_mode);
  });
});

describe('ROUND', () => {
  it('should round the dog_point property of the first form to 2 decimal places', () => {
    const result = ROUND(forms[0]['dog_point'] as number, 2);
    expect(result).toBe(0.1);
  });
});

describe('getArgumentNames', () => {
  it('should not treat a property name after a dot as an identifier', () => {
    const names = getArgumentNames("$choice.foo === 'yes'");
    expect(names.has('$choice')).toBe(true);
    expect(names.has('foo')).toBe(false);
  });

  it('should still detect a bare identifier with the same name as a property', () => {
    const names = getArgumentNames("$choice.foo === foo");
    expect(names.has('$choice')).toBe(true);
    expect(names.has('foo')).toBe(true);
  });
});

describe('evaluateExpression', () => {
  it('should not be affected by an unrelated context key sharing the name of an accessed property', () => {
    expect(evaluateExpression("$choice.foo === 'yes'", {$choice: {foo: 'yes'}})).toBe(true);
    expect(
      evaluateExpression("$choice.foo === 'yes'", {$choice: {foo: 'yes'}, foo: 'no'}),
    ).toBe(true);
  });
});
