import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

/** The link at the bottom of the privacy, rules, support and credits pages: back to the page whose link
    (with state={{ from }}, like the ones in BeforeYouPlay) sent you here, or to the menu */
export default function BackLink() {
    const navigate = useNavigate();
    const from = useLocation().state?.from;
    const goBack = (e) => { e.preventDefault(); navigate(-1); };
    return (
        <p className="text-center mt-4 mb-1">
            {from
                ? <Link to={from} onClick={goBack} className="fw-bold">← Back</Link>
                : <Link to="/home" className="fw-bold">← Back to Game Temple</Link>}
        </p>
    );
}
