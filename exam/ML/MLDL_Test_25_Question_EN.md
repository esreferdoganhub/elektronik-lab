# Machine Learning – Coding and Concepts Test (25 Questions)

Focus: pandas/DataFrame, `df.drop`, feature engineering, `train_test_split`, `random_state`, `fit/transform`, standardization–normalization, learning rate, the minimum of MSE, over/underfitting, data types, libraries, training–prediction code, error metrics, R²/adjusted R², sigmoid and logistic regression.
No question requires calculation. Each question has exactly one correct answer.

---

**1.** Which statement about the forms of the `df.drop` command used in class is **false**?

A) When `axis=1` is given, a column is deleted.
B) When `inplace=True` is given, the deletion is applied directly to `df`.
C) The code `df.drop(122, inplace=True)` deletes row 122 (which is completely empty).
D) The code `df.drop(['day', 'month', 'year'], axis=1, inplace=True)` deletes these three **rows**.
E) With `X = df.drop("FWI", axis=1)` and `y = df["FWI"]`, the target column is removed from X and y is taken separately.

**2.** The columns found by correlation filtering (BUI, DC) are dropped only from `X_train`; `X_test` is left untouched. Which of the following are true?

I. The decision about which columns to drop is made only from `X_train` (from the correlation of the training data).
II. The same columns must also be dropped from `X_test`; otherwise a shape mismatch error occurs.
III. Leaving `X_test` untouched is not a problem; the model simply does not use the extra columns.

A) I and II
B) II and III
C) III only
D) I and III
E) I, II and III

**3.** Which statement about defining X and y is **false**?

A) y is the target column to be predicted; X is the remaining feature columns (e.g. `X = df.drop("FWI", axis=1)`, `y = df["FWI"]`).
B) scikit-learn expects X to be 2-dimensional, in the form (number of rows, number of features).
C) With a single feature, `X = df["Study Hours"]` is enough; sklearn automatically converts a single-column Series to 2 dimensions.
D) Writing `X = df[["Study Hours"]]` produces a DataFrame even when there is a single feature.
E) Since y is a single output, it is given as a Series (1-dimensional).

**4.** X is a DataFrame with 3 features. After the call `a, b, c, d = train_test_split(X, y, test_size=0.2, random_state=15)`, which statement is definitely true?

A) `a` and `b` have the same number of rows.
B) `b` and `c` have the same number of rows.
C) `c` and `d` have the same number of rows.
D) `a` and `d` have the same number of columns.
E) `a` and `c` have the same number of rows, and `a` and `b` have the same number of columns.

**5.** Which of the following about `random_state` are true?

I. If a fixed number is given, the same train/test split is obtained on every run.
II. `random_state=15` produces a more correct split than other numbers.
III. In small datasets, different `random_state` values can noticeably change the test score.

A) I only
B) I and III
C) II and III
D) I and II
E) I, II and III

**6.** Which statement about `fit`, `transform` and `fit_transform` for `StandardScaler` is **false**?

A) `fit` does not change the data; it only computes and stores the mean and standard deviation.
B) `transform` transforms the data using the previously learned mean and standard deviation.
C) `fit_transform` performs the `fit` and `transform` steps one after the other.
D) If `fit_transform` is also applied to the test data, the test set is scaled with its own mean and std; this creates a scale inconsistent with training.
E) Applying `fit_transform` to the whole dataset before splitting prevents test information from leaking into training.

**7.** The model was trained on `X_train` standardized with `StandardScaler`. The score of a new student who studied 20 hours is to be predicted. Which approach is correct?

A) Put 20 into a DataFrame with the column name, `transform` it with the same scaler used in training, and pass the result to `model.predict`
B) Write `model.predict(20)`; a single number is enough
C) Make 20 a DataFrame and pass it directly to `model.predict` without scaling
D) Create a new `StandardScaler` and apply `fit_transform` only to this single value
E) Standardize both X and y, and transform the prediction back afterwards

**8.** Which statement about standardization and normalization (min–max) is **false**?

A) Standardization subtracts the mean and divides by the standard deviation: z = (x − µ) / σ.
B) Normalization looks at the min and max values: x′ = (x − x_min) / (x_max − x_min); the result is between 0 and 1.
C) After standardization, values are not squeezed into a bounded range; the mean becomes 0 and the standard deviation 1.
D) Since normalization squeezes all values into 0–1, it is more robust to outliers than standardization.
E) `StandardScaler` and `MinMaxScaler` are located in `sklearn.preprocessing`.

**9.** The same gradient descent code is run with the same learning rate on raw data and on standardized data. Which of the following are true?

I. If the learning rate is too large, the steps overshoot the minimum; instead of decreasing, MSE may increase and explode.
II. If the learning rate is too small, MSE decreases but very slowly.
III. The same learning rate that explodes on raw data can decrease stably on standardized data.
IV. With the same learning rate, gradient descent works equally stably on raw and standardized data; scaling does not change the result.

A) I and II
B) II, III and IV
C) I, II and III
D) I, II and IV
E) I, III and IV

**10.** While explaining why the slope and intercept (m, c) that minimize MSE can be found directly with an equation, which statement is **false**?

A) MSE is bowl-shaped in the (m, c) space; the smallest value is at the bottom of the bowl.
B) To find this line, `LinearRegression` performs trial and error with small steps (gradient descent).
C) At the bottom point the slope of the tangent (the derivative) is zero; therefore the partial derivatives with respect to m and c are set to 0 and solved.
D) The solution gives c = ȳ − m·x̄; therefore the line passes through the point (x̄, ȳ).
E) If the data are very large, gradient descent is preferred because the matrix computation becomes difficult.

**11.** Training and test results of three models:
- Model X: low performance in both training and test (the model cannot capture the data)
- Model Y: very high performance in training, noticeably lower in test
- Model Z: high and close performance in training and test

Which matching is correct?

A) X: overfitting, Y: underfitting, Z: good generalization
B) X: underfitting, Y: good generalization, Z: overfitting
C) X: good generalization, Y: overfitting, Z: underfitting
D) X: overfitting, Y: good generalization, Z: underfitting
E) X: underfitting, Y: overfitting, Z: good generalization

**12.** Which of the following about model complexity and over/underfitting are true?

I. Increasing the polynomial degree increases flexibility; the risk of overfitting also increases.
II. In Lasso/ElasticNet, if α is too large (e.g. the default 1.0, for this dataset), the coefficients are suppressed more than necessary and performance drops.
III. Choosing the degree by looking at the training R² leads to overfitting, since the training R² rises as the degree grows.
IV. A degree-0 (constant) model overfits.

A) I, II and III
B) I, II and IV
C) II, III and IV
D) I and IV
E) IV only

**13.** When the Algerian forest fires dataset was read, `df.info()` showed all columns as `object` (str), even the numeric ones. What is the reason and the solution?

A) Hidden spaces in the column names; `str.strip()` alone converts the columns to numbers.
B) A row containing `day`, the header of the second region, remained between the numeric rows, so the columns stayed as text; that row was deleted and the columns were converted with `astype(int)` / `astype(float)`.
C) Missing values; `dropna` alone converts the types to numbers.
D) pandas always reads every column as `object`; nothing needs to be done for regression.
E) There is no problem, because regression automatically converts the `object` type to numbers.

**14.** Which statement about the feature engineering and cleaning steps in the Algerian dataset is **false**?

A) The `Region` column is a feature created to pass the different conditions of the two regions to the model.
B) The `day`, `month`, `year` columns were removed because they are not physical quantities and the problem is not a time series.
C) The encoding `np.where(df['Classes'].str.contains('not fire'), 0, 1)` sets the rows labeled 'fire' to 1.
D) Scaling and correlation filtering should be done on the whole dataset before splitting, to obtain more reliable statistics.
E) Hidden spaces in the column names are cleaned with `str.strip()`.

**15.** Which matching is **false**?

A) `train_test_split` → `sklearn.model_selection`
B) `StandardScaler`, `MinMaxScaler` → `sklearn.preprocessing`
C) `PolynomialFeatures` → `sklearn.metrics`
D) `read_csv`, `drop`, `info`, `corr` → `pandas` (DataFrame operations)
E) `mean_squared_error`, `r2_score` → `sklearn.metrics`

**16.** Which line(s) in the following code are wrong?

```python
X = df[["Study Hours"]]                                   # (1)
y = df["Exam Score"]                                      # (2)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=15)                 # (3)
scaler = StandardScaler()                                 # (4)
X_train_s = scaler.fit_transform(X_train)                 # (5)
X_test_s  = scaler.fit_transform(X_test)                  # (6)
model = LinearRegression()                                # (7)
model.fit(X_train_s, y_test)                              # (8)
y_pred = model.predict(X_test_s)                          # (9)
print(r2_score(y_test, y_pred))                           # (10)
```

A) (6) and (8)
B) (5) and (8)
C) (1), (6) and (8)
D) (8) only
E) (6), (8) and (9)

**17.** Which statement about error metrics is **false**?

A) The unit of MSE is the square of the output; this makes it hard to interpret.
B) RMSE, being the square root of MSE, converts the error back to the original unit.
C) MAE is more robust to outliers than MSE.
D) MAE is harder to use in gradient descent because it is not differentiable at zero.
E) When comparing two models, their MAE values can be compared directly even if the models were evaluated on different test sets.

**18.** Which of the following about R² and adjusted R² are true?

I. R² is the proportion of the variance of the target variable explained by the model; it does not mean "what percentage of the predictions are correct".
II. Adjusted R² depends on the number of observations and the number of features; adding meaningless features does not increase it.
III. Adjusted R² is always greater than R².

A) I only
B) I and II
C) II and III
D) I and III
E) I, II and III

**19.** Which statement about the sigmoid function is **false**?

A) It has the form σ(z) = 1 / (1 + e^(−z)) and squeezes every real number into the interval (0, 1).
B) For z = 0 the output is exactly 0.5.
C) When the linear output z is negative, the sigmoid output is also negative; therefore the model predicts class 0.
D) When z is very large, the output approaches 1 but does not exceed 1.
E) When z is a very large negative number, the output approaches 0 but does not go below 0.

**20.** Plain linear regression with a 0.5 threshold is used to predict "pass/fail" from study hours. When a single outlier is added at the end of the data, a student who studied 7 hours and actually passed is predicted as "fail". What is the main reason for this?

A) The output going outside the interval [0, 1]
B) The model being overfit
C) The features not being scaled
D) The outlier tilting the line and shifting the study time that corresponds to the 0.5 threshold
E) Log-loss being computed incorrectly

**21.** Which statement about the hypothesis function and the decision rule of logistic regression is **false**?

A) The sigmoid output is not compared with a threshold; it is used directly as the class number.
B) The hypothesis is obtained by putting the linear expression (θ₀ + θ₁x₁ + θ₂x₂ + …) inside the sigmoid.
C) The sigmoid output is interpreted, for example, as the probability that the sample belongs to class 1.
D) If the output is 0.5 or above, class 1 is predicted; if it is below, class 0 is predicted.
E) During training the deviations are measured with log-loss and minimized with gradient descent.

**22.** Which of the following about OvR and OvO in multi-class classification are true?

I. In OvR, a model separating each class from the rest is trained for each class, and the model giving the highest probability wins.
II. In OvO, a separate model is trained for each pair of classes, and the result is decided by voting.
III. As the number of classes increases, the number of OvO models grows quickly compared with OvR.
IV. In OvR, the probabilities given by the models always sum to 1.

A) I and II
B) I and IV
C) II and IV
D) I, II and IV
E) I, II and III

**23.** Which statement about the confusion matrix and precision/recall is **false**?

A) Precision shows how many of the samples we called "positive" are actually positive; it is prioritized when reducing FP is important (e.g. a spam filter).
B) Recall shows how many of the actual positives we caught; it is prioritized when reducing FN is important (e.g. diabetes diagnosis).
C) FP are the samples that are actually positive but predicted negative; FN are those that are actually negative but predicted positive.
D) Accuracy can be misleading on imbalanced data.
E) In classification, confusion-matrix-based metrics are used instead of regression metrics such as MSE.

**24.** Which of the following about the F-score and accuracy are true?

I. In the Fβ score, if β > 1, recall is more important.
II. If β < 1, precision is more important.
III. The F-score is between 0 and 1; if it is close to 1, the model is strong in terms of both precision and recall.
IV. The F1 score is the arithmetic mean of precision and recall.

A) I and II
B) I, II and III
C) II, III and IV
D) I, III and IV
E) III only

**25.** Which of the following about logistic regression are true?

I. Although its name contains "regression", it is a classification algorithm in supervised learning.
II. In binary classification the classes are usually encoded as 1 and 0; we decide which class represents what.
III. It uses the output of linear regression with a 0.5 threshold without applying any transformation; the sigmoid is not needed.

A) I only
B) III only
C) I and III
D) I and II
E) II and III

---
---

# Answer Key and Explanations

| Question | Answer | Explanation |
|---|---|---|
| 1 | D | From the notes: "axis=1 deletes a column, inplace=True applies the deletion directly to df". `['day','month','year']` are **columns**, not rows; the time variables are dropped as columns with `axis=1` |
| 2 | A | The "Critical Rule" in the notes: every statistic and decision is learned only from X_train (I). The dropped columns must also be dropped from X_test, otherwise a shape mismatch error occurs (II). III contradicts this rule |
| 3 | C | Even with a single feature, `df["Study Hours"]` produces a Series and `LinearRegression.fit` raises the error "Expected a 2-dimensional container". The fix is double square brackets |
| 4 | E | The return order is `X_train, X_test, y_train, y_test`. Matching row counts: `a`–`c` (training input/output) and `b`–`d` (test). `a` and `b` have the same columns. `d` is a Series, so it does not have 3 columns. Training and test row counts differ |
| 5 | B | A fixed number gives the same split (I). No number produces a "more correct" split (II is false). On small data the score is sensitive to the split, as the random_state experiment in the notes shows (III) |
| 6 | E | Applying `fit_transform` to the whole dataset before splitting **leaks** test information into training. So the statement in E is reversed |
| 7 | A | "Prediction with New Data" in the notes: giving a single number raises the error "Expected 2D array" (B); forgetting to scale gives a nonsensical result (≈ 400) (C). Golden rule: only `transform` with the **same** scaler used in training. Using a new scaler (D) breaks this rule; in the notes y is not scaled (E) |
| 8 | D | Min–max is **sensitive** to outliers: a single extreme value distorts the whole range and the other values are squeezed into a narrow band. Standardization is generally more robust |
| 9 | C | From the notes: if the step size is too large the error explodes, if too small it is very slow (I, II). With the same learning rate the error explodes on raw data but decreases quickly and stably on standardized data (III). IV contradicts this observation: scaling makes gradient descent more stable and efficient |
| 10 | B | `LinearRegression` (OLS) does not do trial and error; it solves in one step with an analytical formula. Gradient descent is used for large data |
| 11 | E | From the notes: if the model cannot capture the data, it "underfits" (degree 0 learns nothing). High training and low test → overfitting. Training and test R² close and high → good generalization |
| 12 | A | As the degree increases, the risk of overfitting increases (I). α = 1.0 suppressed the coefficients more than necessary in Lasso/ElasticNet for this data and lowered performance (II). As the degree increases the training R² rises, so choosing the degree by training R² is misleading (III). Degree 0 is a constant model that "learns nothing"; it does not overfit (IV is false) |
| 13 | B | The reason all columns stay `object` is the `day` header row left in between. `dropna` does not delete it, and `strip` only cleans the column names. After it is deleted, the types are converted to `int`/`float`. Regression cannot work with `object` columns |
| 14 | D | The "Critical Rule" in the notes: if scaling and correlation filtering are done on the whole dataset before splitting, test information leaks into training (data leakage); every statistic is learned only from X_train |
| 15 | C | `PolynomialFeatures` is in `sklearn.preprocessing`; `sklearn.metrics` is for performance measures |
| 16 | A | (6): only `transform`, not `fit_transform`, should be applied to the test set. (8): the model should be trained with `y_train`; training with `y_test` is both wrong and causes a row count mismatch error |
| 17 | E | When comparing two models, the same data and the same test set must be used; MAE values on different test sets cannot be compared directly |
| 18 | B | R² is the explained variance (I). Adjusted R² depends on n and p and does not rise with a meaningless feature (II). Adjusted R² is always less than or equal to R² (III is false) |
| 19 | C | The sigmoid output is always in the interval (0, 1) and is never negative. If z is negative, the output is below 0.5 and class 0 is predicted |
| 20 | D | The outlier changes the direction of the line and shifts the study time corresponding to the 0.5 threshold; the class of points near the threshold changes. The output going outside [0,1] is a separate problem |
| 21 | A | From the notes: the sigmoid output is interpreted as a probability and a threshold (0.5) is used to convert it to a class (hθ(x) ≥ 0.5 → 1, otherwise 0). It is not directly the class number. B, C, D and E are statements from the notes |
| 22 | E | OvR: K models, highest probability (I). OvO: K(K−1)/2 models, voting (II). With many classes the number of OvO models explodes (III). OvR probabilities do not have to sum to 1 (IV is false) |
| 23 | C | The definitions of FP and FN are swapped. FP: actually negative but predicted positive; FN: actually positive but predicted negative |
| 24 | B | β > 1 weights recall, β < 1 weights precision (I, II). The F-score is between 0 and 1; close to 1 means both precision and recall are strong (III). The formula in the notes is F1 = 2·P·R / (P + R), not the plain (arithmetic) mean of precision and recall (IV is false) |
| 25 | D | It is a classification algorithm (I); the classes are encoded as 1/0 and we decide their meaning (II). Logistic regression passes the linear expression through the sigmoid; the sigmoid is required (III is false) |
