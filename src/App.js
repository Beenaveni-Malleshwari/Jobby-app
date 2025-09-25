import {Component} from 'react'
import {
  BrowserRouter,
  Route,
  Switch,
  Redirect,
  Link,
  withRouter,
} from 'react-router-dom'
import Cookies from 'js-cookie'
import './App.css'

const apiStatus = {
  initial: 'INITIAL',
  inProgress: 'IN_PROGRESS',
  success: 'SUCCESS',
  failure: 'FAILURE',
}

// ---------------- Protected Route ----------------
const ProtectedRoute = ({component: Component, ...rest}) => {
  const token = Cookies.get('jwt_token')
  return (
    <Route
      {...rest}
      render={props =>
        token ? <Component {...props} /> : <Redirect to="/login" />
      }
    />
  )
}

// ---------------- Login ----------------
class Login extends Component {
  state = {showErrorMsg: false, username: '', password: '', errorMsg: ''}

  userInput = e => this.setState({username: e.target.value})
  userPassword = e => this.setState({password: e.target.value})

  onSuccess = jwtToken => {
    Cookies.set('jwt_token', jwtToken, {expires: 30})
    const {history} = this.props
    history.replace('/')
  }

  onFailure = msg => this.setState({showErrorMsg: true, errorMsg: msg})

  submitForm = async e => {
    e.preventDefault()
    const {username, password} = this.state
    const response = await fetch('https://apis.ccbp.in/login', {
      method: 'POST',
      body: JSON.stringify({username, password}),
    })
    const data = await response.json()
    response.ok
      ? this.onSuccess(data.jwt_token)
      : this.onFailure(data.error_msg)
  }

  render() {
    const {username, password, showErrorMsg, errorMsg} = this.state
    return (
      <div className="login-container">
        <form className="login-form" onSubmit={this.submitForm}>
          <img
            src="https://assets.ccbp.in/frontend/react-js/logo-img.png"
            alt="website logo"
          />
          <label htmlFor="username">USERNAME</label>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={this.userInput}
            id="username"
          />
          <label htmlFor="password">PASSWORD</label>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={this.userPassword}
            id="password"
          />
          <button type="submit">Login</button>
          {showErrorMsg && <p>{errorMsg}</p>}
        </form>
      </div>
    )
  }
}

// ---------------- Header ----------------
const Header = withRouter(props => {
  const {history} = props
  const logOut = () => {
    Cookies.remove('jwt_token')
    history.replace('/login')
  }
  return (
    <nav className="navbar">
      <ul>
        <li>
          <Link to="/">
            <img
              src="https://assets.ccbp.in/frontend/react-js/logo-img.png"
              alt="website logo"
            />
          </Link>
        </li>
        <li>
          <Link to="/">Home</Link>
        </li>
        <li>
          <Link to="/jobs">Jobs</Link>
        </li>
        <li>
          <button onClick={logOut}>Logout</button>
        </li>
      </ul>
    </nav>
  )
})

// ---------------- Home ----------------
const Home = () => (
  <div className="home-container">
    <Header />
    <h1>Find The Job That Fits Your Life</h1>
    <p>
      Millions of people are searching for jobs, salary information, company
      reviews. Find the job that fits your abilities and potential.
    </p>
    <Link to="/jobs">
      <button>Find Jobs</button>
    </Link>
  </div>
)

// ---------------- Employment & Salary Lists ----------------
const employmentTypesList = [
  {label: 'Full Time', id: 'FULLTIME'},
  {label: 'Part Time', id: 'PARTTIME'},
  {label: 'Freelance', id: 'FREELANCE'},
  {label: 'Internship', id: 'INTERNSHIP'},
]

const salaryRangesList = [
  {label: '10 LPA and above', id: '1000000'},
  {label: '20 LPA and above', id: '2000000'},
  {label: '30 LPA and above', id: '3000000'},
  {label: '40 LPA and above', id: '4000000'},
]

// ---------------- Jobs Page ----------------
class Jobs extends Component {
  state = {
    apiStatusValue: apiStatus.initial,
    profileStatus: apiStatus.initial,
    userProfile: {},
    jobs: [],
    searchInput: '',
    employmentTypes: [],
    salaryRange: '',
  }

  componentDidMount() {
    this.getUserProfile()
    this.getJobs()
  }

  getUserProfile = async () => {
    this.setState({profileStatus: apiStatus.inProgress})
    const jwtToken = Cookies.get('jwt_token')
    const response = await fetch('https://apis.ccbp.in/profile', {
      headers: {Authorization: `Bearer ${jwtToken}`},
    })
    if (response.ok) {
      const data = await response.json()
      this.setState({
        userProfile: data.profile_details,
        profileStatus: apiStatus.success,
      })
    } else {
      this.setState({profileStatus: apiStatus.failure})
    }
  }

  getJobs = async () => {
    this.setState({apiStatusValue: apiStatus.inProgress})
    const {searchInput, employmentTypes, salaryRange} = this.state
    const jwtToken = Cookies.get('jwt_token')
    const employmentTypeQuery = employmentTypes.join(',')
    const apiUrl = `https://apis.ccbp.in/jobs?employment_type=${employmentTypeQuery}&minimum_package=${salaryRange}&search=${searchInput}`
    const response = await fetch(apiUrl, {
      headers: {Authorization: `Bearer ${jwtToken}`},
    })
    if (response.ok) {
      const data = await response.json()
      const jobs = data.jobs.map(each => ({
        id: each.id,
        title: each.title,
        companyLogoUrl: each.company_logo_url,
        employmentType: each.employment_type,
        location: each.location,
        packagePerAnnum: each.package_per_annum,
        rating: each.rating,
        jobDescription: each.job_description,
      }))
      this.setState({jobs, apiStatusValue: apiStatus.success})
    } else {
      this.setState({apiStatusValue: apiStatus.failure})
    }
  }

  handleSearchChange = e => this.setState({searchInput: e.target.value})
  handleSearchClick = () => this.getJobs()
  handleEmploymentChange = e => {
    e.preventDefault()
    const {employmentTypes} = this.state
    const value = e.target.value
    const updated = employmentTypes.includes(value)
      ? employmentTypes.filter(type => type !== value)
      : [...employmentTypes, value]
    this.setState({employmentTypes: updated}, this.getJobs)
  }
  handleSalaryChange = e =>
    this.setState({salaryRange: e.target.value}, this.getJobs)

  renderProfileView = () => {
    const {userProfile, profileStatus} = this.state
    if (profileStatus === apiStatus.inProgress)
      return <div data-testid="loader">Loading Profile...</div>
    if (profileStatus === apiStatus.failure)
      return (
        <div>
          <button onClick={this.getUserProfile}>Retry</button>
        </div>
      )
    return (
      <div className="profile-section">
        <img src={userProfile.profile_image_url} alt="profile" width="100" />
        <h1>{userProfile.name}</h1>
        <p>{userProfile.short_bio}</p>
      </div>
    )
  }

  renderJobsView = () => {
    const {jobs, apiStatusValue} = this.state

    if (apiStatusValue === apiStatus.inProgress)
      return <div data-testid="loader">Loading...</div>

    if (apiStatusValue === apiStatus.failure)
      return (
        <div className="failure-view">
          <img
            src="https://assets.ccbp.in/frontend/react-js/failure-img.png"
            alt="failure view"
          />
          <h1>Oops! Something Went Wrong</h1>
          <p>We cannot seem to find the page you are looking for</p>
          <button onClick={this.getJobs}>Retry</button>
        </div>
      )

    if (jobs.length === 0)
      return (
        <div className="no-jobs">
          <img
            src="https://assets.ccbp.in/frontend/react-js/no-jobs-img.png"
            alt="no jobs"
          />
          <h1>No Jobs Found</h1>
          <p>We could not find any jobs. Try other filters</p>
        </div>
      )

    return (
      <ul className="jobs-list">
        {jobs.map(job => (
          <li key={job.id}>
            <Link to={`/jobs/${job.id}`}>
              <img src={job.companyLogoUrl} alt="company logo" />
              <h3>{job.title}</h3>
              <p>{job.rating}</p>
              <p>{job.location}</p>
              <p>{job.employmentType}</p>
              <p>{job.packagePerAnnum}</p>
              <h4>Description</h4>
              <p>{job.jobDescription}</p>
            </Link>
          </li>
        ))}
      </ul>
    )
  }

  render() {
    const {searchInput} = this.state
    return (
      <div className="jobs-page">
        <Header />
        <div className="jobs-content">
          <div className="left-column">
            {this.renderProfileView()}

            <div className="filters">
              <div>
                <h1>Type of Employment</h1>
                <ul>
                  {employmentTypesList.map(each => (
                    <li key={each.id}>
                      <input
                        type="checkbox"
                        id={each.id}
                        value={each.id}
                        onChange={this.handleEmploymentChange}
                      />
                      <label htmlFor={each.id}>{each.label}</label>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h1>Salary Range</h1>
                <ul>
                  {salaryRangesList.map(each => (
                    <li key={each.id}>
                      <input
                        type="radio"
                        name="salary"
                        id={each.id}
                        value={each.id}
                        onChange={this.handleSalaryChange}
                      />
                      <label htmlFor={each.id}>{each.label}</label>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="right-column">
            <div className="search-bar">
              <input
                type="search"
                placeholder="Search"
                value={searchInput}
                onChange={this.handleSearchChange}
              />
              <button data-testid="searchButton" onClick={this.handleSearchClick}>
                Search
              </button>
            </div>

            <h2>Jobs</h2>
            {this.renderJobsView()}
          </div>
        </div>
      </div>
    )
  }
}

// ---------------- Job Details ----------------
class JobDetails extends Component {
  state = {jobDetails: null, similarJobs: [], status: apiStatus.initial}

  componentDidMount() {
    this.getJobDetails()
  }

  getJobDetails = async () => {
    const {match} = this.props
    const {id} = match.params
    this.setState({status: apiStatus.inProgress})
    const jwtToken = Cookies.get('jwt_token')
    const response = await fetch(`https://apis.ccbp.in/jobs/${id}`, {
      headers: {Authorization: `Bearer ${jwtToken}`},
    })
    if (response.ok) {
      const data = await response.json()
      this.setState({
        jobDetails: data.job_details,
        similarJobs: data.similar_jobs,
        status: apiStatus.success,
      })
    } else {
      this.setState({status: apiStatus.failure})
    }
  }

  render() {
    const {jobDetails, similarJobs, status} = this.state
    if (status === apiStatus.inProgress)
      return <div data-testid="loader">Loading...</div>
    if (status === apiStatus.failure)
      return (
        <div className="failure-view">
          <Header />
          <img
            src="https://assets.ccbp.in/frontend/react-js/failure-img.png"
            alt="failure view"
          />
          <h1>Oops! Something Went Wrong</h1>
          <p>We cannot seem to find the page you are looking for</p>
          <button onClick={this.getJobDetails}>Retry</button>
        </div>
      )
    if (!jobDetails) return null

    return (
      <div className="job-details-container">
        <Header />
        <h1>{jobDetails.title}</h1>
        <img src={jobDetails.company_logo_url} alt="company logo" />
        <p>{jobDetails.job_description}</p>
        <p>Location: {jobDetails.location}</p>
        <p>Package: {jobDetails.package_per_annum}</p>
        <p>Employment Type: {jobDetails.employment_type}</p>
        <p>Rating: {jobDetails.rating}</p>
        <h2>Skills</h2>
        <ul className="skills-list">
          {jobDetails.skills.map(skill => (
            <li key={skill.name}>
              <img src={skill.image_url} alt={skill.name} />
              <p>{skill.name}</p>
            </li>
          ))}
        </ul>
        <h2>Life at Company</h2>
        <p>{jobDetails.life_at_company.description}</p>
        <img
          src={jobDetails.life_at_company.image_url}
          alt="life at company"
        />
        <a
          href={jobDetails.company_website_url}
          target="_blank"
          rel="noreferrer"
        >
          Visit
        </a>

        <h2>Similar Jobs</h2>
        <ul className="similar-jobs">
          {similarJobs.map(job => (
            <li key={job.id}>
              <Link to={`/jobs/${job.id}`}>
                <img src={job.company_logo_url} alt="company logo" />
                <h3>{job.title}</h3>
                <p>{job.rating}</p>
                <p>{job.location}</p>
                <p>{job.employment_type}</p>
                <p>{job.job_description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    )
  }
}

// ---------------- Not Found ----------------
const NotFound = () => (
  <div className="not-found-container">
    <Header />
    <img
      src="https://assets.ccbp.in/frontend/react-js/not-found-img.png"
      alt="not found"
    />
    <h1>Page Not Found</h1>
    <p>We're sorry, the page you requested could not be found</p>
  </div>
)

// ---------------- App ----------------
const App = () => (
  <BrowserRouter>
    <Switch>
      <Route exact path="/login" component={Login} />
      <ProtectedRoute exact path="/" component={Home} />
      <ProtectedRoute exact path="/jobs" component={Jobs} />
      <ProtectedRoute exact path="/jobs/:id" component={JobDetails} />
      <Route component={NotFound} />
    </Switch>
  </BrowserRouter>
)

export default App
