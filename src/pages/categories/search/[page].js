import MainLayout from "@/layouts/MainLayout";
import Head from "next/head";
import { Fragment, useEffect, useState, useCallback } from "react";
import CategoriesLayout from "@/layouts/CategoriesLayouts";
import Icons from "@/components/Icons";
import ProjectCard from "@/components/ProjectCard";
import Pagination from "@/components/Pagination";
import SearchBar from "@/components/SearchBar";
import CategoryFaqSection from "@/components/CategoryFaqSection";
import { useSelector, useDispatch } from "react-redux";
import { getSearchResults, getFavouriteItems } from "@/service/api";
import { debounce } from "lodash";
import { setFavouriteList } from "../../../../redux/app/features/projectsSlice";
import { useRouter } from "next/router";
import AdSense from "@/components/AdSense";
import { performance } from "@/utils/performance";

const slugify = (text) => {
    if (!text) return "";
    return text
        .replace(/\s+/g, "-")
        .replace(/\-+/g, "-")
        .replace(/^\-+|\-+$/g, "");
};

const SearchCategories = ({initialProjects, initialTotalResults, initialTotalPages, initialPage}) => {
    const router = useRouter();
  // Get the search term from Redux (if needed)
  const reduxSearchTerm = useSelector(
    (store) => store.projectinfo.homepagestore.searchTrem
  );
  const favouriteList = useSelector((state) => state.projectinfo.favouriteList);
  const { token } = useSelector((store) => store.logininfo);
  const isAuthenticated = useSelector(
    (store) => store.logininfo.isAuthenticated
  );
  const dispatch = useDispatch();

//   const [projects, setProjects] = useState([]); 
  const [totalResults, setTotalResults] = useState(initialTotalResults || 0); 
//   const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages || 1); // Total pages for pagination
  const [fileType, setFileType] = useState(router.query.fileType || "");
  const [projectType, setProjectType] = useState(router.query.type || "");

  const [projects, setProjects] = useState(initialProjects || []);
  const [currentPage, setCurrentPage] = useState(initialPage || 1);

   // Two separate states: one for the raw input and one for the debounced query.
  const [searchInput, setSearchInput] = useState(router.query.search || "");
  const [searchQuery, setSearchQuery] = useState(router.query.search || "");
  const [fallbackType, setFallbackType] = useState(null);

    // When URL changes (user navigates via pagination), update page and (optionally) refetch
  useEffect(() => {
    const pageFromUrl = router.query.page ? parseInt(router.query.page, 10) : 1;
    setCurrentPage(pageFromUrl);
    // If you want to refetch data on client nav (optional):
    // fetchSearchResults(searchQuery, pageFromUrl);
  }, [router.query.page]);


  // Fetch favorites if not already fetched
  const [favouritesFetched, setFavouritesFetched] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !favouritesFetched) {
      getFavouriteItems()
        .then((favRes) => {
          dispatch(setFavouriteList(favRes.data.favorites || []));
          setFavouritesFetched(true); // Mark as fetched so we don't re-fetch
        })
        .catch((error) => {
          console.error("Error fetching favorites:", error);
          // Optionally mark as fetched to avoid repeated attempts
          setFavouritesFetched(true);
        });
    }
  }, [isAuthenticated, favouritesFetched, dispatch]);


  // Update local input state on every keystroke.
//   const handleInputChange = (e) => {
//     const value = e.target.value;
//     setSearchInput(value);
//     debouncedUpdateQuery(value);
//   };

    const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);
    debouncedUpdateQuery(value);

    // Update the URL immediately as user types
    const { page, ...queryWithoutPage } = router.query;
    let newQuery = { ...queryWithoutPage };
    if (value) {
        newQuery.search = value;
    } else {
        delete newQuery.search;
    }
    // Always reset to page 1 on search change
    router.replace({
        pathname: '/categories/search',
        query: newQuery,
    }, undefined, { shallow: true }); // shallow keeps state, no SSR
    };


  // Debounce the update of the search query.
  const debouncedUpdateQuery = useCallback(
    debounce((value) => {
      setSearchQuery(value);
      setCurrentPage(1);
    }, 500),
    []
  );

  // Fetch search results whenever the debounced search query or filters change.
  useEffect(() => {
    const fetchSearchResults = async (query, page) => {
      try {
        const response = await getSearchResults(query, page, 12, fileType, projectType);
        setProjects(response.data.projects);
        setTotalResults(response.data.totalResults);
        setTotalPages(response.data.totalPages);
        setFallbackType(response.data.fallbackType || null);
      } catch (error) {
        console.error("Error fetching search results:", error);
      }
    };

    fetchSearchResults(searchQuery, currentPage);
  }, [searchQuery, currentPage, fileType, projectType]);

  // Form submission (if needed for an immediate search)
  const handleFormSubmit = (e) => {
    e.preventDefault();
    // Here, searchQuery is already updated via debounce.
    // If needed, you could also call fetchSearchResults immediately.
  };

//   const handlePageChange = (newPage) => {
//     setCurrentPage(newPage);
//   };

    const handlePageChange = (newPage) => {
        // Remove any "page" param from query
        const { page, ...queryWithoutPage } = router.query;

        if (newPage === 1) {
            router.push({
            pathname: `/categories/search`,
            query: queryWithoutPage,
            });
        } else {
            router.push({
            pathname: `/categories/search/${newPage}`,
            query: queryWithoutPage,
            });
        }
    };


  const handleFilterChange = (filterName, value) => {
    // Build new query, but remove this filter if value is empty ("All")
    let newQuery = { ...router.query, page: undefined }; // Remove page param, page will be in path
    // Always remove the page param on filter change
    delete newQuery.page;
    
    if (value) {
        newQuery[filterName] = value;
    } else {
        delete newQuery[filterName];
    }

    // Update state for controlled selects
    if (filterName === 'fileType') setFileType(value);
    if (filterName === 'type') setProjectType(value);
    if (filterName === 'search') setSearchQuery(value);

    // Always route to `/categories/search` (page 1)
    router.push({
        pathname: '/categories/search',
        query: newQuery,
    });
  };


  return (
    <Fragment>
      <Head>
        <title>{currentPage > 1 ? `Find Your Perfect Design | Cadbull AutoCAD File Search - Page ${currentPage}` : 'Find Your Perfect Design | Cadbull AutoCAD File Search'}</title>

        <meta name="description" content={currentPage > 1 ? `Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more. Page ${currentPage}.` : "Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more."} />
        
        {/* Pagination SEO: noindex, follow for pagination pages */}
        {currentPage > 1 && (
          <>
            <meta name="robots" content="noindex, follow" />
          </>
        )}
        
        {/* Pagination SEO: Previous/Next links */}
        {currentPage > 1 && (
          <link rel="prev" href={currentPage === 2 ? `${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search` : `${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search/${currentPage - 1}`} />
        )}
        {currentPage < totalPages && (
          <link rel="next" href={`${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search/${currentPage + 1}`} />
        )}
        
        <meta property="og:title" content={currentPage > 1 ? `Find Your Perfect Design | Cadbull AutoCAD File Search - Page ${currentPage}` : 'Find Your Perfect Design | Cadbull AutoCAD File Search'} />
        <meta property="og:description" content={currentPage > 1 ? `Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more. Page ${currentPage}.` : "Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more."} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search`} />
        {/* <meta property="og:image" content={project?.photo_url} /> */}
        {/* <meta name="twitter:card" content="summary_large_image" /> */}
        <link
          rel="canonical"
          href={currentPage > 1 ? `${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search/${currentPage}` : `${process.env.NEXT_PUBLIC_FRONT_URL}/categories/search`}
        />
        <meta name="twitter:title" content={currentPage > 1 ? `Find Your Perfect Design | Cadbull AutoCAD File Search - Page ${currentPage}` : 'Find Your Perfect Design | Cadbull AutoCAD File Search'} />
        <meta name="twitter:description" content={currentPage > 1 ? `Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more. Page ${currentPage}.` : "Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more."} />
        {/* <meta name="twitter:image" content={project?.photo_url} /> */}
        <meta name="keywords" content="autocad,autocad file,dwg file,dwg.,autocad files dwg,architecture plan,home plan, modern building,plan,hotel plan,architecture blocks,interior design blocks, autocad blocks,dwg blocks, modern architecture plan in dwg , modern architecture plan dwg, dwg files, architecture projects in autocad, dwg file download, download free dwg, 3ds, autocad, dwg, block, cad, 2d cad library, cad library dwg, cad model library, cad detail library, online cad library, cad symbol library, cad symbol library, cad parts library, cad" />

        {/* 1. BreadcrumbList Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Home",
                  "item": process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com"
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "name": "Categories",
                  "item": `${process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com"}/categories`
                },
                {
                  "@type": "ListItem",
                  "position": 3,
                  "name": "Search Results",
                  "item": `${process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com"}/categories/search`
                }
              ]
            })
          }}
        />

        {/* 2. CollectionPage Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              "name": currentPage > 1 ? `Find Your Perfect Design | Cadbull AutoCAD File Search - Page ${currentPage}` : 'Find Your Perfect Design | Cadbull AutoCAD File Search',
              "description": currentPage > 1 ? `Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more. Page ${currentPage}.` : "Discover a vast collection of high-quality AutoCAD DWG files. Search Cadbull for house plans, building layouts, kitchen designs, and more.",
              "url": `${process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com"}/categories/search`
            })
          }}
        />

        {/* 3. ItemList Schema */}
        {projects?.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "ItemList",
                "name": "Searched CAD Drawings",
                "numberOfItems": projects.length,
                "itemListElement": projects.map((project, idx) => ({
                  "@type": "ListItem",
                  "position": idx + 1,
                  "name": project.work_title,
                  "url": `${process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com"}/detail/${project.id}/${project.slug || slugify(project.work_title)}`
                }))
              })
            }}
          />
        )}

        {/* 4. FAQPage Schema for Search & AI Overview (GEO/AEO) extraction */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": [
                {
                  "@type": "Question",
                  "name": "How do I search for specific CAD drawings on Cadbull?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "You can use the search bar at the top of the categories or search page. Enter keywords like 'house plan', 'sofa block', or 'elevation' to find relevant AutoCAD DWG files."
                  }
                },
                {
                  "@type": "Question",
                  "name": "Are the search results drawings free to download?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Search results show both free and premium Gold CAD drawings. Free files can be downloaded by registered users, whereas Gold files require an active subscription."
                  }
                },
                {
                  "@type": "Question",
                  "name": "Can I filter CAD search results by format or drawing type?",
                  "acceptedAnswer": {
                    "@type": "Answer",
                    "text": "Yes, you can filter your search results using the type selector (All, Free, Gold) and sort by drawing type or file formats such as DWG, SketchUp (SKP), and 3D drawings."
                  }
                }
              ]
            })
          }}
        />
      </Head>
      <CategoriesLayout 
        title="Search Results" 
        description="Cadbull presents a variety of online drawings including DWG, Cad, AutoCAD, and 3D drawings. Find exactly what you need." 
        type="Categories" 
        pageName="Search Results"
      >
        <section>
          <div className="container">
            <div className="row mb-4 mb-md-5">
              <div className="col-lg-12">
                <div className="d-flex justify-content-between align-items-md-center flex-column flex-md-row gap-3">
                  <div>
                    <h2 className="h5">
                      Showing results for:{" "}
                      <span className="text-primary">
                        {searchQuery || "All Projects"}
                      </span>{" "}
                      <small className="text-grey fs-12">
                        ({totalResults} RESULTS)
                      </small>
                    </h2>
                  </div>
                  <div className="w-100">
                    <div className="d-flex gap-3 justify-content-end flex-column flex-md-row">
                      <form onSubmit={e => { e.preventDefault(); handleFilterChange('search', searchInput); }}>
                        {/* onSubmit={handleFormSubmit} */}
                        <SearchBar
                            value={searchInput}
                            onChange={(val) => {
                              setSearchInput(val);
                              debouncedUpdateQuery(val);
                            }}
                            onSubmit={(val) => handleFilterChange('search', val)}
                            placeholder="For ex. House Plan"
                            containerClassName=""
                        />
                      </form>
                      {/* File Type and Project Type Filters */}
                      <div className="d-none d-xl-flex gap-2">
                        <div className="d-flex">
                          <span className="input-group-text bg-white border-end-0 rounded-end-0 pe-0">
                            Type:
                          </span>
                          <select 
                            value={projectType} 
                            // onChange={(e) => setProjectType(e.target.value)}
                            onChange={e => handleFilterChange('type', e.target.value)}
                            className="form-select border-start-0 rounded-start-0"
                          >
                            <option value="">All</option>
                            <option value="Gold">Gold</option>
                            <option value="Free">Free</option>
                          </select>
                        </div>
                        <div className="d-flex">
                          <span className="input-group-text bg-white border-end-0 rounded-end-0 pe-0">
                            File Type:
                          </span>
                          <select 
                            value={fileType} 
                            // onChange={(e) => setFileType(e.target.value)}
                            onChange={e => handleFilterChange('fileType', e.target.value)}
                            className="form-select border-start-0 rounded-start-0"
                          >
                            <option value="">All</option>
                            <option value="DWG">DWG</option>
                            <option value="3d sketchup">3d sketchup</option>
                            <option value="3d max">3d max</option>
                            <option value="Revit">Revit</option>
                            <option value="PDF">PDF</option>
                            <option value="BIM">BIM</option>
                            <option value="DXF">DXF</option>
                            <option value="JPEG">JPEG</option>
                            <option value="Photoshop">Photoshop</option>
                            <option value="App">App</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {fallbackType === 'partial' && (
              <div className="alert alert-warning text-center" role="alert">
                We couldn't find an exact match for <strong>"{searchQuery}"</strong>. Showing files that partially match your words.
              </div>
            )}
            {fallbackType === 'latest' && (
              <div className="alert alert-info text-center" role="alert">
                We couldn't find any matches for <strong>"{searchQuery}"</strong>. Here are the latest files.
              </div>
            )}

            {/* Projects Grid */}
            <div className="row g-4 justify-content-center mb-4">
              {projects.length > 0 ? (
                projects.map((project) => (
                  <div className="col-md-6 col-lg-4 col-xl-4" key={project.id}>
                    <ProjectCard {...project} favorites={favouriteList} />
                  </div>
                ))
              ) : (
                <div className="col-12 py-5 text-center">
                  <div className="mb-4 d-flex justify-content-center">
                    <div className="d-flex align-items-center justify-content-center bg-light rounded-circle shadow-sm" style={{ width: "100px", height: "100px" }}>
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="#8c8c8c" width={45} height={45}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                      </svg>
                    </div>
                  </div>
                  <h3 className="fw-bold text-dark mb-3">No Results Found</h3>
                  <p className="text-muted mx-auto mb-4" style={{ maxWidth: "500px", fontSize: "16px" }}>
                    Oops! We couldn't find any CAD files matching your search. Try adjusting your filters or searching with different keywords.
                  </p>
                  <button 
                    className="btn btn-primary px-4 py-2 rounded-pill fw-medium"
                    onClick={() => {
                        setSearchInput('');
                        debouncedUpdateQuery('');
                        router.push('/categories/search');
                    }}
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </div>

            {/* AdSense */}
            <AdSense slot="9615035443" format="fluid" layout="in-article" />

            {/* Pagination Component */}
            <div className="row  justify-content-center ">
              <div className="col-md-6 col-lg-5 col-xl-4">
                <div className="text-center">
                  {/* <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    goToPreviousPage={() => handlePageChange(currentPage - 1)}
                    goToNextPage={() => handlePageChange(currentPage + 1)}
                    dispatchCurrentPage={handlePageChange}
                  /> */}

                  

                  <Pagination
                    basePath="/categories/search"
                    currentPage={currentPage}
                    totalPages={totalPages}
                    // onPageChange={handlePageChange}
                    onPageChange={handlePageChange}
                    query={router.query}
                  />
                </div>
              </div>
            </div>

            {/* Category FAQs Section */}
            <CategoryFaqSection categoryName="CAD Drawings" />
          </div>
        </section>
      </CategoriesLayout>
    </Fragment>
  );
};

export async function getServerSideProps({ params, query, res }) {
  const startTime = Date.now();
  const page = params?.page ? parseInt(params.page, 10) : 1;
  const search = query.search || '';
  const fileType = query.fileType || '';
  const type = query.type || '';

  // ⚡ Aggressive caching for search results
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');

  try {
    // ⚡ Direct API call without performance monitoring overhead
    const response = await getSearchResults(search, page, 12, fileType, type);

    const totalTime = Date.now() - startTime;
    if (totalTime > 2000) {
      console.warn(`⚠️ [SLOW-SEARCH-ALERT] SearchPage-SSR took ${totalTime}ms - query: "${search}", page: ${page}`);
    } else {
      console.log(`⚡ SearchPage-SSR completed: ${totalTime}ms - query: "${search}", results: ${response.data?.projects?.length || 0}`);
    }

    return {
      props: {
        initialProjects: response.data?.projects || [],
        initialTotalResults: response.data?.totalResults || 0,
        initialTotalPages: response.data?.totalPages || 1,
        initialPage: page,
        initialSearch: search,
        initialFileType: fileType,
        initialType: type,
        fallbackType: response.data?.fallbackType || null,
      }
    };
  } catch (error) {
    const totalTime = Date.now() - startTime;
    console.error(`❌ SearchPage-SSR error (${totalTime}ms):`, error.message);
    
    return {
      props: {
        initialProjects: [],
        initialTotalResults: 0,
        initialTotalPages: 1,
        initialPage: page,
        initialSearch: search,
        initialFileType: fileType,
        initialType: type,
      }
    };
  }
}


SearchCategories.getLayout = function getLayout(page) {
  return <MainLayout>{page}</MainLayout>;
};

export default SearchCategories;
