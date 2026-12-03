# Categorical double negative controls with an interactive treatment effect

## Research question

- **Question and intended use.** Proximal Causal Inference, task T03. $E[Y(1)-Y(0)]$ in the full synthetic population, on the risk-difference scale. This is a StatArena evaluation candidate.
- **Behavior under test.** Evaluate the marginal risk difference when a binary latent confounder affects the treatment and modifies its effect, with two informative binary negative controls. The covariate interaction gives a concrete nuisance-model specification challenge.

## Study design and data source

- **Motivation and references.** Shi, X., Miao, W., Nelson, J. C., and Tchetgen Tchetgen, E. J. (2020). Multiply robust causal inference with double-negative control adjustment for categorical unmeasured confounding. JRSS-B 82(2), 521–540. Section 4, arXiv PDF pp. 17–18 and journal p. 533. In the author code see Simulation_Table1/functions.R, do.one, and Simulation_Table1/NegCtrl_Simulation.R for the fixed settings. Section 2.2 gives the binary negative-control identification formula. arXiv:1808.04906v3, 2019-09-04, and the author's Table 1 simulation code. The journal PDF text in Section 4 lists normal covariates, while the preprint specifies uniform covariates and the executable author code uses runif. The preprint and code agree on the nine slope coefficients for the W and Y baseline probability, including the product. Use uniform covariates as specified by the preprint and author implementation, including the product term in the baseline Bernoulli risk. The normal-covariate reading of the journal's displayed law would allow W's probability to exceed one. Factors the same joint law in causal order by Bayes' rule before intervening on A. The eight primitive X columns are exported. The product X7 X8 is derived from them. The paper's five model specifications are analysis conditions on a single DGP. The contribution registers one mechanism and one generating scenario. The paper reports 0.07 after rounding. Verification integrates the full law. [Published article](https://doi.org/10.1111/rssb.12361) and [version read](https://arxiv.org/pdf/1808.04906v3) and [companion source](https://github.com/shixu0830/NegativeControlCategorical/tree/bf46a66c7198ba02017e29e0b1e03a18ab99d5f8/Simulation_Table1).
- **Population and sampling.** Independent synthetic individuals with eight independent Uniform(0,1) observed baseline covariates. The source used 4,000 datasets of size 2,000. Proposed table sizes are 2,000. Independent people and independent tables.

## DAG and identification

- **Variables and causal structure.** X represents eight observed covariates. X_latent represents binary latent confounder. A represents treatment. Z represents exposure-side proxy. W represents outcome-side proxy. Y represents binary outcome. The equations specify timing and independence.
- **DAG edges.** `X -> X_latent, X -> A, X -> Z, X -> W, X -> Y, X_latent -> A, X_latent -> Z, X_latent -> W, X_latent -> Y, A -> Z, A -> Y`
- **Assumptions.** Use consistency, no interference, and exchangeability given $X$ and $X_{\mathrm{latent}}$. The negative controls satisfy $W\perp(A,Z)\mid(X,X_{\mathrm{latent}})$ and $Z\perp Y\mid(A,X,X_{\mathrm{latent}})$. The arm propensities conditional on $X$ and the latent state lie strictly in $(0,1)$. Conditional on $A=a,X=x$, the difference in expected $W$ between $Z=1$ and $Z=0$ is $0.2+0.2a$. Thus the binary conditional probability matrix is invertible. The outcome bridge is $h(a,x,w)=(1-0.5a)b(x)+0.5aw$. It satisfies $E[Y\mid A,Z,X]=E[h(A,X,W)\mid A,Z,X]$.

## Variables and data-generating process

- **Variables and observed input.** The unit is one individual row. Methods receive `X1`, `X2`, `X3`, `X4`, `X5`, `X6`, `X7`, `X8`, `A`, `Z`, `W`, `Y`. The latent states, disturbances and reference calculations stay in the review materials.
- **Draw order and scenarios.** Draw X, X_latent, A, Z, W and Y in that order using independent Bernoulli draws at the indicated conditional probabilities. Conditional on its parents each draw uses a fresh random innovation. A row is one person. The registered settings are source categorical. For each sample size and scenario, the replicate index maps deterministically to a seed recorded in the review materials via NumPy SeedSequence, with an independent stream for every attempted table.

### Structural equations

- **Structural parents.** `X -> X_latent, X -> A, X -> Z, X -> W, X -> Y, X_latent -> A, X_latent -> Z, X_latent -> W, X_latent -> Y, A -> Z, A -> Y`

```math
\begin{aligned}
X_k &\stackrel{\mathrm{iid}}{\sim}\operatorname{Unif}(0,1),\quad k=1,\ldots,8,\\
p(x)&=\operatorname{expit}\{-0.01-0.01\textstyle\sum_{k=1}^8x_k+0.20x_7x_8\},\\
q_a(x)&=\operatorname{expit}\{-0.01-0.01\textstyle\sum_{k=1}^8x_k+0.20x_7x_8-0.2a\},\\
r_a&=0.4+0.4a,\qquad v_a(x)=r_aq_a(x),\\
s(x)&=\{1-p(x)\}v_0(x)+p(x)v_1(x),\\
b(x)&=\operatorname{expit}\{-1-0.1(\textstyle\sum_{k=1}^8x_k+x_7x_8)\},\\
X_{\mathrm{latent}}\mid X=x&\sim\operatorname{Bernoulli}\{s(x)\},\\
A\mid X=x,X_{\mathrm{latent}}=u&\sim\operatorname{Bernoulli}\{g(x,u)\},\\
g(x,1)&=p(x)v_1(x)/s(x),\qquad
g(x,0)=p(x)\{1-v_1(x)\}/\{1-s(x)\},\\
Z\mid A=a,X=x,X_{\mathrm{latent}}=u&\sim\operatorname{Bernoulli}\{j(a,x,u)\},\\
j(a,x,1)&=1,\qquad j(a,x,0)=q_a(x)(1-r_a)/\{1-v_a(x)\},\\
W\mid X=x,X_{\mathrm{latent}}=u&\sim\operatorname{Bernoulli}\{b(x)+0.5u\},\\
Y\mid A=a,X=x,X_{\mathrm{latent}}=u&\sim\operatorname{Bernoulli}\{b(x)+0.25au\}.
\end{aligned}
```

| Symbol | Meaning | Definition or setting |
| --- | --- | --- |
| $X_k,x_k,k$ | Measured covariates and their indices | Eight independent Unif(0,1) coordinates per person |
| $X_{\mathrm{latent}},u$ | Unmeasured confounder and its state | Binary, success probability $s(x)$ |
| $A,a$ | Treatment and arm | Binary, conditional probability $g(x,u)$ |
| $Z,W,Y$ | Observed negative exposure control, negative outcome control, and outcome | Binary draws with the probabilities in the last three rows of equations |
| $\operatorname{expit}(t)$ | Inverse logit | $1/(1+\exp(-t))$ |
| $p,q_a,r_a,v_a,s$ | Source-factorization probabilities | $p=P(A=1\mid X=x)$, $q_a=P(Z=1\mid A=a,X=x)$, $r_a=0.4+0.4a$, $v_a=r_aq_a$, and $s=(1-p)v_0+pv_1$ |
| $b,g,j$ | Baseline risk, causal draw order for A and Z | $b$ is the stated inverse-logit function. $g$ and $j$ are the Bayes refactorizations above. |

## Data-generating process and estimand

- **Estimand.** $E[Y(1)-Y(0)]$ in the full synthetic population, on the risk-difference scale.
- **Truth check.** Changing $a$ in the outcome law changes the mean by $0.25u$. Integrate $0.25s(X)$ over the eight original independent uniforms. The private ZIP gives the piecewise Irwin–Hall quadrature and a direct tensor-quadrature cross-check.

## Benchmark comparison

- **Output and comparator.** Compare categorical bridge standardization and the source multiply robust estimator with logistic outcome regression adjusted for the observed X only. Use each method's nominal 95% interval when supplied. Methods return a point estimate and may return a nominal 95% interval for this scalar target.
- **Scoring and replication.** Attempt 1,000 independent tables per scenario and table size, pairing every table across methods. Within each setting, report bias and RMSE over valid point estimates. Report interval coverage over all attempted tables, with a missing or invalid interval counted as noncoverage, and mean interval length over valid intervals. Report point and interval failure counts separately, including nonfinite values and inverted interval bounds. If pooled, weight the scenario and size cells equally and report the cell results. The comparison is proposed.

## Materials and access

- **Public materials.** [Published article](https://doi.org/10.1111/rssb.12361) and [version read](https://arxiv.org/pdf/1808.04906v3) and [companion source](https://github.com/shixu0830/NegativeControlCategorical/tree/bf46a66c7198ba02017e29e0b1e03a18ab99d5f8/Simulation_Table1). The proposal cites the sources and describes the synthetic mechanism. The review materials include a separately written Python generator.
- **Reproduction and protected materials.** The matching review archive is `proximal-shi-2020-categorical-dnc-v1.zip`. It contains the eight collection files, exact configurations, a replicate seed rule, source notes, a reference calculation and local check records. From the supplied student toolkit, run `python collect.py check path/to/extracted-mechanism --run --n 128` with Python 3.12 and numpy==2.3.5. Use the seed and scenario records in the review archive. Evaluation run settings and the smoke-check sample are available to the maintainer through private review.
