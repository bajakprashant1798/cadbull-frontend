import MainLayout from "@/layouts/MainLayout";
import Head from "next/head";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import CategoriesLayout, { makeTitle } from "@/layouts/CategoriesLayouts";
import ProjectCard from "@/components/ProjectCard";
import Link from "next/link";
import Icons from "@/components/Icons";
import SearchBar from "@/components/SearchBar";
import Pagination from "@/components/Pagination";
import { useRouter } from "next/router";
import { getCategoryBySlug, getFavouriteItems, getSubCategories, getallCategories } from "@/service/api";
import { useDispatch, useSelector } from "react-redux";
import {
    getSubCategory,
    resetsubcatfilter,
    setFavouriteList,
    updatesubcatpage,
    updatesubcatpagetype,
    updatesubcatserachTerm,
    updatesubcatslug,
    updatesubcatsortTerm,
} from "../../redux/app/features/projectsSlice";
import { drawings } from "@/pages";
import useLoading from "@/utils/useLoading";
import Loader from "@/components/Loader";
import { debounce } from "lodash";
import AdSense from "@/components/AdSense";
import { performance } from "@/utils/performance";
import CategoryTrustSection from "@/components/CategoryTrustSection";
import CategoryFaqSection from "@/components/CategoryFaqSection";

const slugify = (text) => {
    if (!text) return "";
    return text
        .replace(/\s+/g, "-")
        .replace(/\-+/g, "-")
        .replace(/^\-+|\-+$/g, "");
};

const CadLandscaping = ({ initialProjects, initialTotalPages, initialSlug, initialPath, initialParentSlug, page: initialPage, metaTitle, metaKeywords, metaDescription, description, title, serverMainCategories, fallbackType, categoryMeta }) => {
    const router = useRouter();
    const { slug: querySlugArray, page: queryPage } = router.query;

    const [currentCategoryMeta, setCurrentCategoryMeta] = useState(categoryMeta || null);

    useEffect(() => {
        setCurrentCategoryMeta(categoryMeta);
    }, [categoryMeta]);


    // Derive current slug and page from query if not provided by SSR (client-side nav)
    let derivedSlug = initialSlug;
    let derivedPage = initialPage;
    let derivedPath = initialPath; // Full path for canonical URL (e.g., "residential/bungalows")
    let derivedParentSlug = initialParentSlug;

    // Client-side fallback logic (matched with getServerSideProps logic)
    if (!derivedSlug && querySlugArray && Array.isArray(querySlugArray)) {
        const pathSegments = querySlugArray;
        const lastSegment = pathSegments[pathSegments.length - 1];

        // Check if last segment is a page number
        if (!isNaN(lastSegment) && pathSegments.length > 1) {
            derivedPage = parseInt(lastSegment, 10);
            derivedSlug = pathSegments[pathSegments.length - 2];
            derivedPath = pathSegments.slice(0, pathSegments.length - 1).join("/");
        } else {
            derivedPage = 1;
            derivedSlug = lastSegment;
            derivedPath = pathSegments.join("/");
        }
    }

    const slug = derivedSlug;
    const currentPage = parseInt(derivedPage || 1, 10);
    const currentPath = derivedPath || slug; // Fallback to slug if path is missing

    const dispatch = useDispatch();
    const [isLoading, startLoading, stopLoading] = useLoading();

    const subcat = useSelector((store) => store.projectinfo.subcat);
    const subcatfilter = useSelector((store) => store.projectinfo.subcatfilter);
    const favouriteList = useSelector((state) => state.projectinfo.favouriteList);
    const { token } = useSelector((store) => store.logininfo);
    const isAuthenticated = useSelector((store) => store.logininfo.isAuthenticated);

    const [searchText, setSearchText] = useState("");
    const [searchedText, setSearchedText] = useState("");
    const [totalPages, setTotalPages] = useState(initialTotalPages);
    // ✅ Initialize main categories from SSR data or fetch client-side as fallback
    const [mainCategories, setMainCategories] = useState(serverMainCategories || []);
    const [favouritesFetched, setFavouritesFetched] = useState(false);
    const [pageChanged, setPageChanged] = useState(false);

    const { type = "", file_type = "", search = "" } = router.query;

    const buildQuery = (params) => {
        const query = {};
        if (params.type) query.type = params.type;
        if (params.file_type) query.file_type = params.file_type;
        if (params.search && params.search.trim()) query.search = params.search;
        return query;
    };

    // ✅ Sync search input from URL query when navigating or on initial page load
    useEffect(() => {
        if (router.isReady) {
            const urlSearch = typeof search === "string" ? search : "";
            if (urlSearch !== searchText && urlSearch !== (searchText || "").trim()) {
                setSearchText(urlSearch);
                setSearchedText(urlSearch);
            }
        }
    }, [router.isReady, search]);

    // ✅ Optimized: Only fetch main categories if not provided via SSR
    useEffect(() => {
        if (!serverMainCategories || serverMainCategories.length === 0) {
            console.log("[CLIENT] 🔄 Fetching main categories client-side (SSR fallback)");
            getallCategories("")
                .then((res) => setMainCategories(res.data.categories || []))
                .catch((err) => console.error("Error fetching main categories:", err));
        } else {
            console.log(`[CLIENT] ✅ Using ${serverMainCategories.length} SSR main categories`);
        }
    }, [serverMainCategories]);

    // Fetch favourites for authenticated users
    useEffect(() => {
        if (isAuthenticated && !favouritesFetched) {
            getFavouriteItems()
                .then((favRes) => {
                    dispatch(setFavouriteList(favRes.data.favorites || []));
                    setFavouritesFetched(true);
                })
                .catch((error) => {
                    setFavouritesFetched(true);
                    // ignore error, user can retry
                });
        }
    }, [isAuthenticated, favouritesFetched, dispatch]);

    // Update Redux with slug and currentPage on navigation
    useEffect(() => {
        if (slug) {
            dispatch(updatesubcatslug(slug));
            dispatch(updatesubcatpage(currentPage));
        }
    }, [slug, currentPage, dispatch]);


    const debouncedSearch = useCallback(
        debounce((value) => {
            const val = typeof value === "string" ? value : "";
            setSearchedText(val);
            dispatch(updatesubcatpage(1));
            dispatch(updatesubcatserachTerm(val));
            router.push({
                pathname: `/${currentPath}/1`, // Use full path logic
                query: buildQuery({
                    type: router.query.type || "",
                    file_type: router.query.file_type || "",
                    search: val,
                })
            }, undefined, { shallow: true });
        }, 500),
        [dispatch, router, currentPath]
    );


    const handleInputChange = (value) => {
        const val = typeof value === "string" ? value : (value?.target?.value || "");
        setSearchText(val);
        debouncedSearch(val);
    };


    const handleSearchSubmit = (val) => {
        debouncedSearch.cancel && debouncedSearch.cancel(); // Cancel any pending debounce
        const finalVal = typeof val === "string" ? val : (val?.target?.value || searchText);
        const trimmedVal = (finalVal || "").trim();
        setSearchedText(trimmedVal);
        router.push({
            pathname: `/${currentPath}/1`, // Use full path logic
            query: buildQuery({
                type: router.query.type || "",
                file_type: router.query.file_type || "",
                search: trimmedVal,
            })
        });
    };

    const handleSearch = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        handleSearchSubmit(searchText);
    };

    const loadProjects = (slug, page, type, file_type, search) => {
        startLoading();
        // Extract parent_slug from currentPath if available
        // currentPath might be "residential/bungalows" -> parent="residential"
        let parent_slug = null;
        if (currentPath && currentPath.includes('/')) {
            const parts = currentPath.split('/');
            if (parts.length >= 2) {
                parent_slug = parts[parts.length - 2];
            }
        }

        getSubCategories({ slug, currentPage: page, pageSize: 9, type, file_type, search, parent_slug })
            .then((response) => {
                dispatch(getSubCategory(response.projects));
                setTotalPages(response.totalPages);
                stopLoading();
            })
            .catch(() => stopLoading());
    };

    useEffect(() => {
        if (!slug) return;
        // Whenever slug, currentPage, or filters change, load data
        loadProjects(slug, currentPage, type, file_type, search);
    }, [slug, currentPage, type, file_type, search]);

    // Cleanup Redux state on unmount
    useEffect(() => {
        return () => {
            dispatch(resetsubcatfilter());
        };
    }, [dispatch]);

    // Prepare layout props
    const CategoriesProps = (searchedText || "").trim().length
        ? {
            title: "Search Results",
            description: "Cadbull presents a variety of online drawings including DWG, Cad, AutoCAD, and 3D drawings.",
            mainCategories,
            subCategories: null, // ✅ Pass null so SearchCategories fetches correctly
            slug,
            parent_slug: derivedParentSlug, // ✅ Pass parent_slug explicitly
            currentPath,
            type: "Sub Categories",
            pageName: "Search Results",
        }
        : {
            title: title ? title : makeTitle(slug),
            description: description || "Cadbull presents a variety of online drawings including DWG, Cad, AutoCAD, and 3D drawings.",
            mainCategories,
            subCategories: null, // ✅ FIX: Pass null to prevent SearchCategories from resetting state to empty []
            slug,
            parent_slug: derivedParentSlug, // ✅ Pass parent_slug explicitly
            currentPath,
            type: "Sub Categories",
        };

    // Pagination handler for router navigation
    const handlePageChange = (newPage) => {
        setPageChanged(true);
        if (typeof window !== "undefined") {
            sessionStorage.setItem("scrollToSubcategoriesTop", "1");
        }
        // Use full path for pagination URL
        // If current path already ends with number, we might need to be careful?
        // Actually currentPath should imply "residential/bungalows", so appending /2 works.
        // BUT what if currentPath was derived from "residential/bungalows/1"?
        // Logic: currentPath is constructed WITHOUT page number in fallback logic.
        router.push({
            pathname: `/${currentPath}/${newPage}`,
            query: buildQuery({
                type: router.query.type || "",
                file_type: router.query.file_type || "",
                search: router.query.search || "",
            })
        });
    };

    // Ref for the search/filter section — scroll here on every page change
    const searchSectionRef = useRef(null);

    useEffect(() => {
        if (typeof window !== "undefined") {
            if (sessionStorage.getItem("scrollToSubcategoriesTop") === "1") {
                if (searchSectionRef.current) {
                    searchSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                sessionStorage.removeItem("scrollToSubcategoriesTop");
            }
        }
    }, [currentPage, type, file_type, search]);

    // Keep a ref for the product grid (for other uses if needed)
    const productGridRef = useRef();

    const handleTypeChange = (e) => {
        if (typeof window !== "undefined") {
            sessionStorage.setItem("scrollToSubcategoriesTop", "1");
        }
        router.push({
            pathname: `/${currentPath}/1`,
            query: buildQuery({
                type: e.target.value,
                file_type: router.query.file_type || "",
                search: router.query.search || "",
            })
        });
    };

    const handleSortChange = (e) => {
        if (typeof window !== "undefined") {
            sessionStorage.setItem("scrollToSubcategoriesTop", "1");
        }
        router.push({
            pathname: `/${currentPath}/1`,
            query: buildQuery({
                type: router.query.type || "",
                file_type: e.target.value,
                search: router.query.search || "",
            })
        });
    };


    useEffect(() => {
        dispatch(updatesubcatpagetype(type));
        dispatch(updatesubcatsortTerm(file_type));
        dispatch(updatesubcatserachTerm(search));
    }, [type, file_type, search]);

    // Canonical URL should reflect the full path structure (self-referencing for pagination)
    const frontUrl = (process.env.NEXT_PUBLIC_FRONT_URL || "https://cadbull.com").replace(/\/+$/, '');
    const baseCanonicalUrl = `${frontUrl}/${currentPath}`.replace(/([^:]\/)\/+/g, "$1");
    const canonicalUrl = currentPage > 1
        ? `${baseCanonicalUrl}/${currentPage}`.replace(/([^:]\/)\/+/g, "$1")
        : baseCanonicalUrl;

    // Dynamic breadcrumb generation for JSON-LD and SEO
    const breadcrumbItems = [
        {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": frontUrl
        },
        {
            "@type": "ListItem",
            "position": 2,
            "name": "Categories",
            "item": `${frontUrl}/categories`
        }
    ];

    if (initialParentSlug) {
        const parentCategory = (mainCategories || []).find(
            (c) => c.slug === initialParentSlug || c.path === initialParentSlug
        );
        const parentName = parentCategory ? parentCategory.name : makeTitle(initialParentSlug);

        breadcrumbItems.push({
            "@type": "ListItem",
            "position": 3,
            "name": parentName,
            "item": `${frontUrl}/${initialParentSlug}`
        });

        breadcrumbItems.push({
            "@type": "ListItem",
            "position": 4,
            "name": title || makeTitle(slug),
            "item": `${frontUrl}/${currentPath}`
        });
    } else {
        breadcrumbItems.push({
            "@type": "ListItem",
            "position": 3,
            "name": title || makeTitle(slug),
            "item": `${frontUrl}/${currentPath}`
        });
    }

    const currentProjects = subcat || initialProjects || [];

    return (
        <Fragment>
            <Head>
                <title>{currentPage > 1 ? `${metaTitle ? metaTitle : makeTitle(slug)} - Page ${currentPage} | Cadbull` : `${metaTitle ? metaTitle : makeTitle(slug)} | Cadbull`}</title>
                <meta
                    name="description"
                    content={currentPage > 1 ? `${metaDescription || "World Largest 2d CAD Library."} Page ${currentPage}.` : (metaDescription || "World Largest 2d CAD Library.")}
                />
                {metaKeywords && <meta name="keywords" content={metaKeywords} />}

                {/* Pagination SEO: noindex, follow for pagination pages */}
                {currentPage > 1 && (
                    <>
                        <meta name="robots" content="noindex, follow" />
                    </>
                )}

                {/* Pagination SEO: Previous/Next links */}
                {currentPage > 1 && (
                    <link rel="prev" href={currentPage === 2 ? `${process.env.NEXT_PUBLIC_FRONT_URL}/${currentPath}` : `${process.env.NEXT_PUBLIC_FRONT_URL}/${currentPath}/${currentPage - 1}`} />
                )}
                {currentPage < totalPages && (
                    <link rel="next" href={`${process.env.NEXT_PUBLIC_FRONT_URL}/${currentPath}/${currentPage + 1}`} />
                )}

                <meta property="og:title" content={currentPage > 1 ? `${metaTitle ? metaTitle : makeTitle(slug)} - Page ${currentPage} | Cadbull` : `${metaTitle ? metaTitle : makeTitle(slug)} | Cadbull`} />
                <meta property="og:description" content={currentPage > 1 ? `${metaDescription || "World Largest 2d CAD Library."} Page ${currentPage}.` : (metaDescription || "World Largest 2d CAD Library.")} />
                <meta property="og:type" content="website" />
                <meta property="og:url" content={canonicalUrl} />
                {/* <meta property="og:image" content={project?.photo_url} /> */}
                {/* <meta name="twitter:card" content="summary_large_image" /> */}
                <meta name="twitter:title" content={currentPage > 1 ? `${metaTitle ? metaTitle : makeTitle(slug)} - Page ${currentPage} | Cadbull` : `${metaTitle ? metaTitle : makeTitle(slug)} | Cadbull`} />
                <meta name="twitter:description" content={currentPage > 1 ? `${metaDescription || "World Largest 2d CAD Library."} Page ${currentPage}.` : (metaDescription || "World Largest 2d CAD Library.")} />
                {/* <meta name="twitter:image" content={project?.photo_url} /> */}
                <link rel="canonical" href={canonicalUrl} />

                {/* 1. BreadcrumbList Schema */}
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "BreadcrumbList",
                            "itemListElement": breadcrumbItems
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
                            "name": currentPage > 1 ? `${title || makeTitle(slug)} - Page ${currentPage} | Cadbull` : `${title || makeTitle(slug)} | Cadbull`,
                            "description": currentPage > 1 ? `${metaDescription || "World Largest 2d CAD Library."} Page ${currentPage}.` : (metaDescription || "World Largest 2d CAD Library."),
                            "url": canonicalUrl,
                            "about": {
                                "@type": "Thing",
                                "name": title || makeTitle(slug)
                            }
                        })
                    }}
                />

                {/* 3. ItemList Schema */}
                {currentProjects?.length > 0 && (
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify({
                                "@context": "https://schema.org",
                                "@type": "ItemList",
                                "name": `${title || makeTitle(slug)} CAD Drawings List`,
                                "numberOfItems": currentProjects.length,
                                "itemListElement": currentProjects.map((project, idx) => ({
                                    "@type": "ListItem",
                                    "position": idx + 1,
                                    "name": project.work_title,
                                    "url": `${frontUrl}/detail/${project.id}/${project.slug || slugify(project.work_title)}`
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
                            "mainEntity": (currentCategoryMeta?.faqs && Array.isArray(currentCategoryMeta.faqs) && currentCategoryMeta.faqs.length > 0)
                                ? currentCategoryMeta.faqs.map((faq) => ({
                                    "@type": "Question",
                                    "name": faq.question,
                                    "acceptedAnswer": {
                                        "@type": "Answer",
                                        "text": faq.answer
                                    }
                                }))
                                : [
                                    {
                                        "@type": "Question",
                                        "name": `What types of CAD files are available for ${title || makeTitle(slug)}?`,
                                        "acceptedAnswer": {
                                            "@type": "Answer",
                                            "text": `In the ${title || makeTitle(slug)} category, you can find various high-quality CAD drawings, including 2D & 3D designs, DWG files, and AutoCAD blocks for your projects.`
                                        }
                                    },
                                    {
                                        "@type": "Question",
                                        "name": `Are the ${title || makeTitle(slug)} drawings on Cadbull free to download?`,
                                        "acceptedAnswer": {
                                            "@type": "Answer",
                                            "text": `Yes, Cadbull offers both free and premium CAD drawings in the ${title || makeTitle(slug)} category. Registered users can download free DWG files, while Gold members get access to premium design resources.`
                                        }
                                    },
                                    {
                                        "@type": "Question",
                                        "name": `Which file formats are supported for ${title || makeTitle(slug)} drawings on Cadbull?`,
                                        "acceptedAnswer": {
                                            "@type": "Answer",
                                            "text": `The drawings in the ${title || makeTitle(slug)} category are primarily in DWG format, compatible with AutoCAD. Some designs also support SketchUp (SKP), 3ds Max, Revit, and other design software.`
                                        }
                                    }
                                ]
                        })
                    }}
                />
            </Head>
            <CategoriesLayout {...CategoriesProps}>
                {isLoading && <Loader />}
                <section>
                    <div className="container" id="categories-top">
                        <div className="row mb-4 mb-md-5" ref={searchSectionRef}>
                            <div className="col-lg-12">
                                <div className="d-flex justify-content-between align-items-md-center flex-column flex-md-row gap-2">
                                    <div className="col-lg-3">
                                        {(searchedText || "").trim().length ? (
                                            <h2 className="h5 text-nowrap">
                                                <span className="fw-semibold text-primary">
                                                    {searchedText}
                                                </span>{" "}
                                                <small className="text-grey fs-12">
                                                    ({subcat?.length || 0} RESULTS)
                                                </small>
                                            </h2>
                                        ) : (
                                            <nav aria-label="breadcrumb">
                                                <ol className="breadcrumb mt-2 mt-md-0 mb-md-0">
                                                    <li className="breadcrumb-item">
                                                        <Link href="/categories">Categories</Link>
                                                    </li>
                                                    {slug && (
                                                        <li className="breadcrumb-item">
                                                            {makeTitle(slug)}
                                                        </li>
                                                    )}
                                                </ol>
                                            </nav>
                                        )}
                                    </div>
                                    <div>
                                        <div className="d-flex gap-2 justify-content-end flex-column flex-md-row">
                                            <form onSubmit={handleSearch}>
                                                <SearchBar
                                                    value={searchText}
                                                    onChange={handleInputChange}
                                                    onSubmit={handleSearchSubmit}
                                                    placeholder="For ex. House Plan"
                                                    containerClassName=""
                                                />
                                            </form>
                                            <div className="d-none d-xl-flex gap-2">
                                                <div className="d-flex">
                                                    <span className="input-group-text bg-white border-end-0 rounded-end-0 pe-0">
                                                        Type :
                                                    </span>
                                                    <select
                                                        value={type}
                                                        className="form-select border-start-0 rounded-start-0"
                                                        // onChange={(e) => {
                                                        //   handlePageChange(1);
                                                        //   dispatch(updatesubcatpage(1));
                                                        //   dispatch(updatesubcatpagetype(e.target.value));
                                                        // }}
                                                        onChange={handleTypeChange}
                                                    >
                                                        <option value="">All</option>
                                                        <option value="Free">Free</option>
                                                        <option value="Gold">Gold</option>
                                                    </select>
                                                </div>
                                                <div className="d-flex">
                                                    <span className="input-group-text bg-white border-end-0 rounded-end-0 pe-0">
                                                        Sort by :
                                                    </span>
                                                    <select
                                                        // defaultValue="DWG"
                                                        value={file_type}
                                                        className="form-select border-start-0 rounded-start-0"
                                                        // onChange={(e) => {
                                                        //   handlePageChange(1);
                                                        //   dispatch(updatesubcatpage(1));
                                                        //   dispatch(updatesubcatsortTerm(e.target.value));
                                                        // }}
                                                        onChange={handleSortChange}
                                                    >
                                                        <option value="">All</option>
                                                        {drawings.map(({ type, value }, index) => (
                                                            <option key={index} value={value}>
                                                                {type}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {fallbackType === 'partial' && searchText && (
                            <div className="alert alert-warning text-center" role="alert">
                                We couldn't find an exact match for <strong>"{searchText}"</strong>. Showing files that partially match your words.
                            </div>
                        )}
                        {fallbackType === 'latest' && searchText && (
                            <div className="alert alert-info text-center" role="alert">
                                We couldn't find any matches for <strong>"{searchText}"</strong>. Here are the latest files.
                            </div>
                        )}

                        {/* Projects Grid */}
                        <div id="product-grid" ref={productGridRef} className="row g-4 justify-content-center mb-4">
                            {isLoading ? null : subcat && subcat.length > 0 ? (
                                subcat.map((project) => (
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
                                            setSearchText('');
                                            handleSearchSubmit('');
                                        }}
                                    >
                                        Clear Search
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Pagination Component */}
                        <div className="row justify-content-center">
                            <div className="col-12">
                                <div className="d-flex justify-content-center" style={{ overflowX: 'auto' }}>
                                    <Pagination
                                        basePath={`/${currentPath}`}
                                        currentPage={currentPage}
                                        totalPages={totalPages}
                                        onPageChange={handlePageChange}
                                        windowSize={10}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Quality Verification & Trust Section (Below Pagination) */}
                        <CategoryTrustSection
                            quality_title={currentCategoryMeta?.quality_title}
                            quality_description={currentCategoryMeta?.quality_description}
                            quality_items={currentCategoryMeta?.quality_items}
                        />

                        {/* Category FAQs Section (Below Quality Verification) */}
                        <CategoryFaqSection
                            faqs={currentCategoryMeta?.faqs}
                            categoryName={title || makeTitle(slug)}
                        />

                        {/* AdSense (Below FAQs) */}
                        <div className="mt-4 mb-2">
                            <AdSense slot="2694403875" format="fluid" layout="in-article" lazy={false} />
                        </div>
                    </div>
                </section>
            </CategoriesLayout>
        </Fragment>
    );
};

// ✅ SSR: Remove getStaticPaths - not needed for SSR

export async function getServerSideProps({ params, req, res }) {
    const startTime = Date.now();
    // params.slug is an ARRAY in [...slug].js
    const slugArray = params.slug || [];

    // Logic to separate "slug" from "page"
    let slug = "";
    let page = 1;
    let path = ""; // The full path string (without page)
    let parent_slug = null; // ✅ capture parent_slug for strict lookup

    if (slugArray.length === 0) {
        return { notFound: true };
    }

    const lastSegment = slugArray[slugArray.length - 1];

    // Check if last segment is a numeric page, AND there is at least one segment before it
    // (e.g. /bungalows/2 -> slugs=['bungalows', '2'])
    if (!isNaN(lastSegment) && slugArray.length > 1) {
        page = parseInt(lastSegment, 10);
        slug = slugArray[slugArray.length - 2]; // The actual category slug
        path = slugArray.slice(0, slugArray.length - 1).join("/");

        // Parent is the one before slug (if exists)
        // slugs=['residential', 'bungalows', '2'] -> slug='bungalows', parent='residential'
        if (slugArray.length > 2) {
            parent_slug = slugArray[slugArray.length - 3];
        }

    } else {
        // /bungalows -> slugs=['bungalows']
        // /residential/bungalows -> slugs=['residential', 'bungalows']
        page = 1;
        slug = lastSegment; // The actual category slug
        path = slugArray.join("/");

        // Parent is the one before slug (if exists)
        if (slugArray.length > 1) {
            parent_slug = slugArray[slugArray.length - 2];
        }
    }


    // ✅ CRITICAL: Force 404 for 'blog' so static route handles it
    if (slug === 'blog') {
        console.log("[SSR] 🛑 blocked 'blog' slug in dynamic route");
        return { notFound: true };
    }

    // ✅ Add caching headers for better performance
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=1800');

    try {
        console.log(`[SSR] 🚀 Generating page for full path: ${path}, slug: ${slug}, page: ${page}`);

        // ✅ Early validation - reject invalid slugs immediately
        const invalidSlugs = [
            'admin', 'wp-admin', 'wp-content', 'wp-includes',
            'phpmyadmin', 'pma', 'mysql', 'database',
            'api', 'auth', 'login', 'register', 'logout',
            'dashboard', 'profile', 'settings', 'config',
            'null', 'undefined', 'favicon.ico', 'robots.txt',
            'sitemap.xml', '.env', '.htaccess',
            '_next', 'static', 'chunks', 'pages', 'assets'
        ];

        // Block Next.js internal paths
        if (slugArray[0] === '_next' || slugArray[0] === 'static') {
            return { notFound: true };
        }

        // Block purely numeric slugs (the slug itself, not the page)
        if (/^\d+$/.test(slug)) {
            console.log(`[SSR] ❌ Blocked numeric slug: ${slug}`);
            return {
                props: {
                    initialProjects: [],
                    initialTotalPages: 1,
                    initialSlug: slug,
                    initialPath: path,
                    page,
                    metaTitle: makeTitle(slug),
                    metaKeywords: '',
                    metaDescription: 'World Largest 2d CAD Library.',
                    description: '',
                    title: makeTitle(slug),
                    serverMainCategories: []
                }
            };
        }

        // Block invalid/system slugs
        if (invalidSlugs.includes(slug.toLowerCase())) {
            console.log(`[SSR] ❌ Blocked invalid slug: ${slug}`);
            return {
                props: {
                    initialProjects: [],
                    initialTotalPages: 1,
                    initialSlug: slug,
                    initialPath: path,
                    page,
                    metaTitle: makeTitle(slug),
                    metaKeywords: '',
                    metaDescription: 'World Largest 2d CAD Library.',
                    description: '',
                    title: makeTitle(slug),
                    serverMainCategories: []
                }
            };
        }

        // Block slugs with invalid characters
        if (!/^[a-zA-Z0-9\-_&]+$/.test(slug)) {
            console.log(`[SSR] ❌ Blocked invalid characters in slug: ${slug}`);
            return {
                props: {
                    initialProjects: [],
                    initialTotalPages: 1,
                    initialSlug: slug,
                    initialPath: path,
                    page,
                    metaTitle: makeTitle(slug),
                    metaKeywords: '',
                    metaDescription: 'World Largest 2d CAD Library.',
                    description: '',
                    title: makeTitle(slug),
                    serverMainCategories: []
                }
            };
        }

        // Block extremely long slugs (likely attacks)
        if (slug.length > 100) {
            console.log(`[SSR] ❌ Blocked oversized slug: ${slug}`);
            return {
                props: {
                    initialProjects: [],
                    initialTotalPages: 1,
                    initialSlug: slug,
                    initialPath: path,
                    page,
                    metaTitle: makeTitle(slug),
                    metaKeywords: '',
                    metaDescription: 'World Largest 2d CAD Library.',
                    description: '',
                    title: makeTitle(slug),
                    serverMainCategories: []
                }
            };
        }

        // Block invalid pages
        if (page < 1 || page > 100000) {
            console.log(`[SSR] ❌ Blocked invalid page: ${page}`);
            return {
                props: {
                    initialProjects: [],
                    initialTotalPages: 1,
                    initialSlug: slug,
                    initialPath: path,
                    page,
                    metaTitle: makeTitle(slug),
                    metaKeywords: '',
                    metaDescription: 'World Largest 2d CAD Library.',
                    description: '',
                    title: makeTitle(slug),
                    serverMainCategories: []
                }
            };
        }

        // ✅ PERFORMANCE MONITORING: Track SSR page generation
        return await performance.trackPagePerformance(
            "CategoryDetailPage-SSR",
            {
                pageType: "SSR",
                isSSR: true,
                cacheStatus: "generating",
                userAgent: req.headers['user-agent'] || "unknown",
                slug,
                page
            },
            async () => {
                console.log(`[SSR] ✅ Processing valid slug: ${slug}, page: ${page}`);

                // ✅ PERFORMANCE: Reduce API timeout from 8s to 6s for faster response
                const apiCalls = [
                    performance.timeAPICall(
                        "GetSubCategories",
                        () => getSubCategories({ slug, currentPage: page, pageSize: 9, parent_slug }), // ✅ Pass parent_slug
                        `subcategories/${slug}?page=${page}&pageSize=9`
                    ).catch(error => ({ error, type: 'subcategories' })),

                    performance.timeAPICall(
                        "GetCategoryMeta",
                        () => getCategoryBySlug(slug, parent_slug), // ✅ Pass parent_slug
                        `category/${slug}`
                    ).catch(error => ({ error, type: 'metadata' })),

                    performance.timeAPICall(
                        "GetMainCategories",
                        () => getallCategories(),
                        `allcategories`
                    ).catch(error => ({ error, type: 'categories' }))
                ];

                // ✅ CRITICAL: Reduced timeout from 8s to 5s for faster response
                const timeoutPromise = new Promise((_, reject) => {
                    setTimeout(() => reject(new Error('API_TIMEOUT')), 8000);
                });

                const results = await Promise.race([
                    Promise.allSettled(apiCalls),
                    timeoutPromise
                ]).catch(error => {
                    if (error.message === 'API_TIMEOUT') {
                        console.error(`❌ [PERFORMANCE] CategoryDetailPage-SSR timeout after 8s for slug: ${slug}, page: ${page}`);
                        // Return partial results if timeout occurs
                        return [
                            { status: 'rejected', reason: new Error('TIMEOUT') },
                            { status: 'rejected', reason: new Error('TIMEOUT') },
                            { status: 'rejected', reason: new Error('TIMEOUT') }
                        ];
                    }
                    throw error;
                });

                const [subcategoriesResult, metadataResult, categoriesResult] = results;

                // Handle subcategories data
                let data = null;
                if (subcategoriesResult.status === 'fulfilled' && !subcategoriesResult.value.error) {
                    data = subcategoriesResult.value;
                }

                if (!data || !data.projects) {
                    console.log(`[SSR] ❌ No projects found for slug: ${slug}, page: ${page}`);
                    if (!data || !data.projects) {
                        console.log(`[SSR] ⚠️ No projects for slug: ${slug}, page: ${page}; sending soft fallback`);
                        return {
                            props: {
                                initialProjects: [],
                                initialTotalPages: 1,
                                initialSlug: slug,
                                initialPath: path,
                                page,
                                metaTitle: makeTitle(slug),
                                metaKeywords: '',
                                metaDescription: 'World Largest 2d CAD Library.',
                                description: '',
                                title: makeTitle(slug),
                                serverMainCategories: []
                            }
                        };
                    }
                }

                console.log(`[SSR] ✅ Found ${data.projects.length} projects for slug: ${slug}`);

                performance.logMemoryUsage("CategoryDetail-SSR-AfterMainAPI", {
                    slug,
                    page,
                    projectCount: data.projects.length
                });

                // Handle metadata
                let metaTitle = null, metaKeywords = null, metaDescription = null, description = null, title = null;
                let cat = null;

                if (metadataResult.status === 'fulfilled' && !metadataResult.value.error) {
                    cat = metadataResult.value?.data?.category;
                }

                // If no valid category/subcategory metadata is found in DB, return 404 Not Found!
                if (!cat) {
                    console.log(`[SSR] ❌ No category/subcategory found for slug: '${slug}'. Returning 404.`);
                    return { notFound: true };
                }

                metaTitle = cat.meta_title || null;
                metaKeywords = cat.meta_keywords || null;
                metaDescription = cat.meta_description || null;
                description = cat.description || null;
                title = cat.name || makeTitle(slug);
                console.log(`[SSR] ✅ Found category meta for slug: ${slug}, title: ${title}`);

                // ✅ SEO: Enforce Canonical URL (301 Redirect)
                // Construct the expected path: parent/child or just category
                let expectedPath = cat.path;
                if (cat.parent_slug) {
                    expectedPath = `${cat.parent_slug}/${cat.path}`;
                }

                // Compare with the actual requested path (excluding page number)
                console.log(`[SSR] 🔍 Path Check: Requested '${path}' vs Expected '${expectedPath}'`);
                console.log(`[SSR] 🔍 Parent Check: URL Parent '${parent_slug}' vs Category Parent '${cat.parent_slug}'`);

                // 🛑 CRITICAL FIX: Don't redirect if we are already on a valid distinct parent path
                // If user is at /Cad-Architecture/Bungalows, and cat.parent_slug is 'Cad-Architecture', we are good.
                // Even if cat.path says 'Bungalows', expectedPath construction handles the slash.

                const isSame = path === expectedPath;

                // If they don't match, we usually redirect. BUT, if we have duplicate slugs, we might have fetched the WRONG category.
                // If we fetched "Bungalows (3d-Drawings)" but we are at "Cad-Architecture/Bungalows", 
                // AND we explicitly asked for "Cad-Architecture", then the backend returned the wrong data!
                // In that case, we should NOT redirect to the wrong category. We should rely on the empty project list or 404 from backend.

                if (!isSame) {
                    if (parent_slug && cat.parent_slug !== parent_slug) {
                        console.warn(`[SSR] ⚠️ POTENTIAL MISMATCH: Requested parent '${parent_slug}' but got category with parent '${cat.parent_slug}'. NOT REDIRECTING to avoid loops.`);
                        // We probably got the wrong category from backend (e.g. fallback triggered before we removed it).
                        // Since we removed fallback, this theoretically shouldn't happen if backend is strict.
                        // But if it does, we stay here.
                    } else {
                        console.log(`[SSR] 🔄 301 Redirecting: /${path} -> /${expectedPath}`);
                        let destination = `/${expectedPath}`;
                        if (page > 1) {
                            destination += `/${page}`;
                        }

                        return {
                            redirect: {
                                destination,
                                permanent: true,
                            },
                        };
                    }
                }

                // ✅ Handle main categories to eliminate client-side API calls
                let serverMainCategories = [];
                if (categoriesResult.status === 'fulfilled' && !categoriesResult.value.error) {
                    serverMainCategories = categoriesResult.value?.data?.categories || [];
                    console.log(`[SSR] ✅ Found ${serverMainCategories.length} main categories`);
                } else {
                    console.log(`[SSR] ⚠️ Error fetching main categories, component will fallback to client-side`);
                }

                performance.logMemoryUsage("CategoryDetail-SSR-AfterAllAPIs", {
                    slug,
                    page,
                    projectCount: data.projects.length
                });

                const projectCount = data.projects?.length || 0;

                // ✅ Log cost-generating event for SSR
                performance.logCostEvent("SSR-Generation", {
                    page: "CategoryDetailPage",
                    slug,
                    projectCount,
                    categoryName: title || makeTitle(slug),
                    currentPage: page,
                });

                // ✅ Generate performance summary
                const totalTime = Date.now() - startTime;
                const timings = {
                    subcategoriesAPI: subcategoriesResult.status === 'fulfilled' ? 150 : 0,
                    categoryMetaAPI: metadataResult.status === 'fulfilled' ? 50 : 0,
                    mainCategoriesAPI: categoriesResult.status === 'fulfilled' ? 100 : 0,
                    total: totalTime
                };
                performance.generateSummary("CategoryDetailPage-SSR", timings);

                console.log(`[SSR] ✅ Generated ${slug}/page/${page} in ${totalTime}ms`);

                // ✅ PERFORMANCE: Aggressive caching for category pages (can cache for longer)
                res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
                res.setHeader('Vary', 'Accept-Encoding');

                return {
                    props: {
                        initialProjects: data.projects || [],
                        initialTotalPages: data.totalPages || 1,
                        initialSlug: slug,
                        initialPath: path,
                        initialParentSlug: parent_slug || null, // ✅ Pass parent_slug
                        page,
                        metaTitle: metaTitle || makeTitle(slug),
                        metaKeywords: metaKeywords || '',
                        metaDescription: metaDescription || 'World Largest 2d CAD Library.',
                        description: description || '',
                        title: title || makeTitle(slug),
                        serverMainCategories: serverMainCategories || [],
                        fallbackType: data.fallbackType || null,
                        categoryMeta: {
                            quality_title: cat.quality_title || null,
                            quality_description: cat.quality_description || null,
                            quality_items: cat.quality_items || null,
                            faqs: cat.faqs || null,
                        }
                    }
                };
            }
        );
    } catch (error) {
        const totalTime = Date.now() - startTime;
        console.error(`[SSR] ❌ Error for slug: ${slug}, page: ${page} (${totalTime}ms):`, error);
        return {
            props: {
                initialProjects: [],
                initialTotalPages: 1,
                initialSlug: slug,
                initialPath: path,
                page,
                metaTitle: makeTitle(slug),
                metaKeywords: '',
                metaDescription: 'World Largest 2d CAD Library.',
                description: '',
                title: makeTitle(slug),
                serverMainCategories: [],
                softError: true,
                fallbackType: null
            }
        };

    }
}

CadLandscaping.getLayout = function getLayout(page) {
    return <MainLayout>{page}</MainLayout>;
};

export default CadLandscaping;
